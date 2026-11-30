'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-1 (30 Nov 2026).
   THE PROMISE (runPlaybookPrep's own comment, and the book reader beside it, runBookReading): the overnight standards
   check "re-reads the row first so a save made while the model was thinking is not overwritten" — a check a person
   ran (with their Allow once, their escalation) is never replaced by HaTi's unattended one.
   THE FAULT: runPlaybookPrep re-reads the row and then writes its own check over whatever is there. The book reader
   asks "is a check already kept?" after its re-read; the new-paper prep did not. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { startHati, startScriptedAi, seedWorkspace, FOLDER_A } = require('./helpers');

const TEXT = 'This Supply Agreement is made between Highland Corporate Ltd and Nordkust Industri AB. '
  + 'The Buyer shall pay each undisputed invoice within 60 days of receipt of the invoice. '
  + 'Each party shall keep the other party\'s information confidential. This Agreement is governed by the laws of California. ';
const VERDICTS = [{ category: 'Payment terms', status: 'deviation', quote: 'within 60 days of receipt of the invoice', position: '≤ 45 days', redline: 'within forty-five (45) days', escalate: false }];
const tu = v => [{ type: 'tool_use', id: 'tu_pb', name: 'playbook_review', input: { verdicts: v } }];
const PLAYBOOK = { _default: { label: 'All contracts', positions: [{ category: 'Data protection', pos: 'preferred', escalate: false }],
  ranges: [{ key: 'paymentDays', op: '<=', value: 45, label: 'Payment terms' }] } };

let ai, h, W;
before(async () => {
  ai = await startScriptedAi();
  h = await startHati({ ANTHROPIC_BASE_URL: ai.base, HATI_AGENTS_AUTO: 'off' });
  W = await seedWorkspace(h, { contracts: [], approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { playbook: PLAYBOOK } });
  const owner = W.users.unrestricted;
  const c = { id: 'MK-R161', name: 'Incoming R161', counterparty: 'Nordkust Industri AB', folder: FOLDER_A, status: 'Under Review',
    source: 'upload', template: null, fields: {}, metadata: {}, obligations: [], audit: [], rounds: [], versions: [],
    signatures: [], comments: [], changes: [], value: 1000, redlineText: '<h2>1. Payment</h2><p>' + TEXT + '</p>', format: 'rich',
    upload: { name: 'a.docx', extractedText: TEXT }, owner: { id: owner.id, name: owner.name } };
  const r = await W.admin.raw('/api/contracts/MK-R161', { method: 'PUT', body: { contract: c } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { if (h) await h.stop(); if (ai) await ai.stop(); });

test('R16-1 a check a person kept while the overnight model was thinking is not overwritten', async () => {
  const kept = { key: '_default', label: 'All contracts', checkedAt: '2026-11-30T08:00:00.000Z', source: 'ai',
    verdicts: [{ category: 'Payment terms', status: 'deviation', quote: 'within 60 days', position: '≤ 45 days',
      accepted: { by: 'Unrestricted Legal', at: '2026-11-30T08:01:00.000Z', why: 'Agreed with finance' } }] };
  ai.script(() => {
    /* the person's own check lands on the record while the model is thinking (written straight into the row) */
    const sqlite = require('node:sqlite');
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      d.exec('PRAGMA busy_timeout = 5000');
      const row = d.prepare('SELECT json FROM contracts WHERE id=?').get('MK-R161');
      const c = JSON.parse(row.json); c.playbook = kept;
      d.prepare('UPDATE contracts SET json=? WHERE id=?').run(JSON.stringify(c), 'MK-R161');
    } finally { d.close(); }
    return tu(VERDICTS);
  });
  const out = await W.admin.json('/api/playbook-prep/run', { method: 'POST' });
  assert.equal(ai.calls.length, 1, 'the model was asked: ' + JSON.stringify(out));
  const c = await W.admin.json('/api/contracts/MK-R161');
  assert.ok(c.playbook, 'a check is on the record');
  assert.ok(!c.playbook.overnight, 'the overnight check did not replace the person\'s: ' + JSON.stringify(c.playbook));
  assert.equal(c.playbook.verdicts[0].accepted && c.playbook.verdicts[0].accepted.why, 'Agreed with finance', 'their Allow once stands');
  assert.equal(out.prepared, 0, 'and nothing is counted as prepared');
});
