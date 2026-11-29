/* DEEP CHECK ROUND 1 — R1-5 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 1"); red at the parent).
   Run: node --test test/f1286-deep-check-r1-viewer-slash-commands.test.js

   THE PROMISE: a Viewer is offered no act — "/" commands "none for a Viewer"; NO BUTTON YOU CANNOT USE.
   THE FAULTS (both FAIL on today's code):
   (a) the "/" list hides only the four commands marked `write`. "/check" (Check against) and "/handover"
       (Handover pack) stay in a Viewer's list, yet their acts are refused by the server for every Viewer:
       POST /api/ai/check and POST /api/contracts/:id/pass both carry `editor`.
   (b) the same commands TYPED skip the list: "Amend many: …", "Email request: …" and "/request MK-n …"
       are read first in every box (caCmdTyped) and run caCmdAct without asking who is typing, so a Viewer
       gets Jambo's busy turn and then the server's English 403 "Viewers have read-only access". */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CA = R('js/copilotacts.js'), SRV = R('server/server.js');
const fnBody = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); return src.slice(i, src.indexOf('\n}', i) + 2); };
const CMDS = /const CA_CMDS = \[[\s\S]*?\];/.exec(CA)[0];

test('R1-5 control: the server refuses a Viewer the check and the pass', () => {
  assert.match(SRV, /app\.post\('\/api\/ai\/check', auth, editor,/);
  assert.match(SRV, /app\.post\('\/api\/contracts\/:id\/pass', auth, editor,/);
  assert.match(SRV, /app\.post\('\/api\/ai\/amend-plan', auth, editor,/);
});

test('R1-5a a Viewer\'s "/" list offers no command the server refuses them (red before the fix)', () => {
  const ctx = { canEdit: () => false, i18t: k => k };
  vm.createContext(ctx);
  vm.runInContext(['const _caT = (k) => k;', 'const CA_CMD_CT = new Set(["prepare","check","handover","request"]);', CMDS,
    fnBody(CA, 'caCmdWord'), fnBody(CA, 'caCmdRows')].join('\n'), ctx);
  const ks = Array.from(ctx.caCmdRows('')).map(r => r.k);
  assert.ok(!ks.includes('check'), 'a Viewer is offered "/check", whose read the server refuses');
  assert.ok(!ks.includes('handover'), 'a Viewer is offered "/handover", whose Send the server refuses');
});

test('R1-5b typed "Amend many: …" runs nothing for a Viewer (red before the fix)', () => {
  const ran = [];
  const ctx = { canEdit: () => false, mayActOn: () => false, i18t: k => k };
  vm.createContext(ctx);
  vm.runInContext(['const _caT = (k) => ({ ca_cmd_lead_amend: "Amend many:", ca_cmd_lead_request: "Email request:" }[k] || k);',
    'function caCmdChgPeriodOf(){ return null; } function caCmdAmnAskable(){ return null; } function caCmdHostOf(){ return "box"; }',
    'function caCmdRefOf(){ return { id: "MK-1" }; }',
    'function caCmdAct(k){ globalThis.__ran.push(k); return true; }', CMDS,
    'function draftWallSay(){ return { ask: "Ask an admin" }; } function draftWallSend(){} function toast(){}',
    fnBody(CA, 'caCmdWord'), fnBody(CA, 'caCmdTypedWrite'), fnBody(CA, 'caCmdViewerWall'), fnBody(CA, 'caCmdTyped')].join('\n'), Object.assign(ctx, { __ran: ran }));
  ctx.caCmdTyped('Amend many: add a data protection clause', 'box');
  ctx.caCmdTyped('Email request: the signed insurance certificate', 'box');
  assert.deepEqual(ran, [], 'a Viewer\'s typed command ran: ' + ran.join(', '));
});

test('R1-5c an Editor\'s typed command still runs, and the Viewer is told why with Ask an admin', () => {
  const ran = [], said = [];
  const ctx = { canEdit: () => true, i18t: k => k };
  vm.createContext(ctx);
  vm.runInContext(['const _caT = (k) => ({ ca_cmd_lead_amend: "Amend many:", ca_cmd_lead_request: "Email request:" }[k] || (k.startsWith("ca_cmd_w_") ? k.slice(9) : k));',
    'function caCmdChgPeriodOf(){ return null; } function caCmdAmnAskable(){ return null; } function caCmdHostOf(){ return "box"; }',
    'function caCmdRefOf(){ return { id: "MK-1" }; }', 'function caCmdAct(k){ globalThis.__ran.push(k); return true; }', CMDS,
    'function draftWallSay(){ return { ask: "Ask an admin" }; } function draftWallSend(){}',
    'function toast(m, k, o){ globalThis.__said.push([m, k, o && o.action && o.action.label]); }',
    fnBody(CA, 'caCmdWord'), fnBody(CA, 'caCmdTypedWrite'), fnBody(CA, 'caCmdViewerWall'), fnBody(CA, 'caCmdTyped')].join('\n'),
  Object.assign(ctx, { __ran: ran, __said: said }));
  ctx.caCmdTyped('Amend many: add a data protection clause', 'box');
  assert.equal(JSON.stringify(ran), '["amend"]', 'an Editor runs it');
  ctx.canEdit = () => false;
  assert.equal(ctx.caCmdTyped('/check MK-1', 'box'), true, 'a Viewer\'s typed write command is taken, not sent to Jambo');
  assert.equal(JSON.stringify(said), JSON.stringify([['viewer_reads_only', 'warn', 'Ask an admin']]));
});
