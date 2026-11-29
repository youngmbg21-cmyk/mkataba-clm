/* DEEP CHECK ROUND 3 — fresh eyes — the negotiation history sent as a Word file carries what stays home.
   Run: node --test --test-reporter=spec test/deep-check/fe-r3-word-history-file.test.js

   THE PROMISE (P1, P2, P5): who on our side RULED on a change never travels (resolvedBy is walled — the
   owner's 14 Aug 2026 ruling kept authors but walled the ruler); a change held under review, kept back from
   a send, or only suggested by a contributor never reaches the other side — "link copy, link refresh,
   email, attached Word file".
   THE FAULT: the Send screen's Word channel with "the negotiation history" chosen attaches
   wordHistoryFile(c) (js/core.js) — no held-back list, no seat. Its builder, negoHistoryExportHtml, reads
   negoTimeline(c, {}): EVERY change on the record, ours held or unsent included, and "Accepted by <the
   colleague who ruled>". The history LINK is rebuilt by allow-list on the server (historyPayload drops
   resolvedBy) and its payload loses held changes (srvLinkStrip); the Word file is the browser's bytes and the
   server attaches them as they come. f945 closed the same hole for the CONTRACT's Word file
   (wordTrackedFile gets shareHeldBackIds) but not for this one.
   FAILS today. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildPortal } = require('../portalworld');

const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.',
  '2. PAYMENT', '2. All invoices are payable within thirty days.'].join('\n');

test('the history Word file names no ruler and carries no held change (red today)', async () => {
  const { win } = buildPortal();
  const c = { id: 'MK-R3H', name: 'Supply Agreement', counterparty: 'Kabras Sugar', status: 'Under Review', folder: 'proc',
    redlineText: BODY, format: 'text', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [] };
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id });
  win.getContract = id => (id === c.id ? c : null);
  win.negoInit(c);
  const cl = win.negoClauseList(c);
  const txt = x => (win.richToText ? win.richToText(x.bodyHtml || '') : String(x.bodyHtml || ''));
  const pay = cl.find(x => /thirty days/.test(txt(x))), sup = cl.find(x => /monthly/.test(txt(x)));
  await win.negoEditClause(c, pay.clauseId, String(pay.bodyHtml).replace('thirty days', 'ninety days'));
  await win.negoEditClause(c, sup.clauseId, String(sup.bodyHtml).replace('monthly', 'weekly'));
  for (const x of win.negoChanges(c)) { x.authorSide = 'owner'; x.author = 'Amina Otieno'; }
  const held = win.negoChanges(c).find(x => x.clauseId === pay.clauseId);
  const ruled = win.negoChanges(c).find(x => x.clauseId === sup.clauseId);
  c.negotiation.holdIds = [held.id];                       // kept back from the send: the link leaves it behind
  held.summary = 'HELD-ninety-days';
  ruled.status = 'accepted'; ruled.resolvedBy = 'Daniel Ruler'; ruled.resolvedAt = new Date().toISOString();
  assert.deepEqual([...win.shareHeldBackIds(c, {})], [held.id], 'fixture: the link leaves the held change behind');

  /* the Word channel's own call for a history send (js/core.js) */
  const CORE = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'core.js'), 'utf8');
  assert.match(CORE, /hist \? await wordHistoryFile\(c\) :/, 'the history file is built with nothing held back');

  const out = await win.docxExtract((await win.wordHistoryFile(c)).bytes);
  assert.ok(!/Daniel Ruler/.test(out.text), 'the colleague who ruled is named in the file sent to the other side');
  assert.ok(!/HELD-ninety-days|ninety/.test(out.text), 'the held change is in the file sent to the other side');
});
