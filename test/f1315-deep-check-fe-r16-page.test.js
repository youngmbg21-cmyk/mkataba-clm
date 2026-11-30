'use strict';
/* DEEP CHECK ROUND 16 — FRESH EYES (separate reviewer, 30 Nov 2026). Run: node --test test/f1315-deep-check-fe-r16-page.test.js
   Playbook, standards and risks on the PAGE. Each test was red on main.
   (f) ANYTHING SETTLED LEAVES THE DECIDERS' LIST THE WAY SIGNING READS IT — and nothing else does (FE16-6): an acceptance
       given against wording that has since moved (staleQuote), or by somebody who may not accept an escalated departure,
       still holds signing (sgDepartureSettled), so it stays on the Playbook's open list, its count and Approvals' pile.
   (g) "EVERY POSITION IS MET" ONLY OF A CHECK THAT ASKED EVERY STANDARD (FE16-7): the Dossier's Standards door (pd2StdGo)
       said it of any check with nothing found — a cut-short or partial one too.
   (h) THE NUMBER ON THE APPROVALS DOOR IS THE LIST BEHIND IT (FE16-8): the door ("N waiting on you") left out the
       departures and the standard changes Mine lists and counts.
   (i) DECIDED BY CLAUDE'S RECOMMENDATION (FE16-9): the check on first open (pbOpenCheckMay) never runs on a signed
       contract — no AI call, nothing written on a signed record, the overnight checks' own rule (isExecutedRow). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnOf = (src, name) => {
  const i = src.indexOf('\nfunction ' + name + '(') + 1; assert.ok(i > 0, name + ' exists');
  let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unclosed ' + name);
};

test('(f) a stale or wrongly given acceptance stays open on the Playbook list, as signing holds it', () => {
  const ctx = { window: {}, document: undefined, console };
  vm.createContext(ctx);
  ctx.window = ctx;
  for (const f of ['js/stdladder.js', 'js/signgate.js']) vm.runInContext(R(f), ctx, { filename: f });
  const lib = [{ id: 'cl-liab', category: 'Liability cap', name: 'Liability cap', preferred: 'Capped at 12 months.' }];
  const pb = { _default: { label: 'All', positions: [{ category: 'Liability cap', clause: 'cl-liab', pos: 'required', escalate: true }] } };
  const dep = over => ({ category: 'Liability cap', status: 'deviation', quote: 'Unlimited.', escalate: true, escalation: { to: { id: 'u-asked' } }, ...over });
  const contracts = [
    { id: 'A', status: 'Draft', playbook: { verdicts: [dep({ accepted: { by: 'Asked', byId: 'u-asked', role: 'legal', at: '2026-11-01', quote: 'Old', staleQuote: true } })] } },
    { id: 'B', status: 'Draft', playbook: { verdicts: [dep({ accepted: { by: 'Someone', byId: 'u-other', role: 'legal', at: '2026-11-01', quote: 'Unlimited.' } })] } },
    { id: 'C', status: 'Draft', playbook: { verdicts: [dep({ accepted: { by: 'Asked', byId: 'u-asked', role: 'legal', at: '2026-11-01', quote: 'Unlimited.' } })] } },
  ];
  Object.assign(ctx, { state: { contracts, settings: {}, tplApprovals: [] }, playbook: () => pb, clauseLibrary: () => lib, i18t: k => k,
    todayISO: () => '2026-11-30', getUsers: () => [{ id: 'u-asked', role: 'legal' }, { id: 'u-other', role: 'legal' }] });
  vm.runInContext(R('js/views/ladder.js'), ctx, { filename: 'ladder.js' });
  const row = ctx.ldStandards().find(r => r.id === 'cl-liab');
  const open = Array.from(row.open, x => x.c.id).sort();
  assert.deepEqual(open, ['A', 'B'], 'what signing still holds left the deciders\' list: open was ' + JSON.stringify(open));
  assert.equal(row.allowed, 1, 'only the properly given acceptance on these words is allowed');
});

test('(g) "every position is met" is said only of a check that asked every standard', () => {
  const src = fnOf(R('js/paperdesk.js'), 'pd2StdGo');
  const said = [];
  const run = playbook => {
    said.length = 0;
    const c = { id: 'A', playbook };
    const ctx = { document: { querySelector: () => null }, getContract: () => c, pd2On: () => true, deskShellOn: () => true,
      pdContract: () => c, pdOnPaper: () => true, pdMidUp: () => false, _pdTab: 'copilot', pd2NotesHiddenGet: () => false, pd2NotesPaint: () => {},
      _pdT: k => k, _pdTn: k => k, i18t: k => k, toast: (m, kind) => said.push([m, kind]), canEdit: () => true, sdCheckAgain: async () => {},
      deviationSummary: x => { const r = x.playbook; const dev = r.verdicts.filter(v => v.status === 'deviation').length, miss = r.verdicts.filter(v => v.status === 'missing').length;
        const complete = (r.truncated || r.standards == null) ? (r.truncated ? false : null) : Number(r.checked || 0) >= Number(r.standards || 0);
        return { dev, miss, ok: !dev && !miss, total: r.verdicts.length, complete }; } };
    vm.createContext(ctx); vm.runInContext(src + '\nthis.go = pd2StdGo;', ctx);
    ctx.go(c);
    return said.slice();
  };
  assert.deepEqual(run({ verdicts: [{ status: 'aligned' }], standards: 1, checked: 1 }), [['pd2_std_all_met', 'ok']]);
  const part = run({ verdicts: [{ status: 'aligned' }], standards: 4, checked: 1 });
  assert.ok(!part.some(x => x[0] === 'pd2_std_all_met'), 'a check that asked 1 of 4 standards was said to meet every position');
  const cut = run({ verdicts: [{ status: 'aligned' }], truncated: true });
  assert.ok(!cut.some(x => x[0] === 'pd2_std_all_met'), 'a cut-short check was said to meet every position');
});

test('(h) the Approvals door counts the piles Mine lists', () => {
  const src = fnOf(R('js/views/approvalsview.js'), 'approvalsDoorCount');
  const ctx = { apApprovalRows: () => [{ mine: true }, { mine: false }], apSignatureRows: () => [{}],
    apnDepRows: () => [{ type: 'departure' }, { type: 'departure' }], apnStdRows: () => [{ type: 'stdchange' }] };
  vm.createContext(ctx); vm.runInContext(src + '\nthis.n = approvalsDoorCount();', ctx);
  assert.equal(ctx.n, 5, 'the door said ' + ctx.n + ' waiting on you; Mine lists 1 approval, 1 signature, 2 departures and 1 change');
});

test('(i) the check on first open never runs on a signed contract', async () => {
  const PB = R('js/playbook.js');
  const i = PB.indexOf('const _pbOpenTried'), j = PB.indexOf('\nfunction deviationSummary(');
  const k = PB.indexOf('\n/* ---- workspace playbook review panel', j);
  assert.ok(i > 0 && j > i && k > j, 'the region exists');
  for (const signed of [{ status: 'Signed' }, { hash: 'abc' }, { execution: { at: '2026-11-01' } }]){
    let review = 0;
    const contracts = { A: { id: 'A', triage: { at: '2026-11-01T00:00:00Z' }, ...signed } };
    const ctx = { window: { PORTAL_MODE: false, pdContract: () => null, mS: () => null }, state: { aiConfigured: true }, API_MODE: () => true, canEdit: () => true,
      jamboOnPress: () => false, pbReviewComplete: () => true, getContract: id => contracts[id] || null, i18t: x => x, setTimeout: fn => fn(), logAudit: () => {}, persist: () => {},
      runPlaybookReview: async () => { review++; return { label: 'Ours', verdicts: [{ status: 'missing' }] }; } };
    vm.createContext(ctx);
    vm.runInContext(PB.slice(i, k) + '\nthis.pbCheckOnOpen = pbCheckOnOpen;', ctx);
    await ctx.pbCheckOnOpen('A');
    assert.equal(review, 0, 'a check (an AI call) ran on a signed contract: ' + JSON.stringify(signed));
    assert.equal(contracts.A.playbook, undefined, 'a check was written onto a signed record');
  }
});
