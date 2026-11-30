/* DEEP CHECK ROUND 12 — fresh eyes (separate reviewer, 30 Nov 2026). Run: node --test test/f1308-deep-check-fe-r12-a-background-answer-is-quiet.test.js
   THE PROMISE: a refusal gives the real reason for this attempt — said where the reader looks, and only there.
   THE FAULT: their answers to our asks are applied through negoResolve by applyNegoDecisions, which never passed
   `quiet`. The background poller applies answers to whatever contract they arrived for, so an answer the funnel
   refuses (the wording is frozen by a signature, or the ask was already adopted) drew a red box on whatever page the
   reader stood on — and, because a refused decision is left unhandled, again on every poll beat. The funnel's own
   comment says the poller reaches negoResolve with quiet:true; this caller did not. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPortal } = require('./portalworld');

const BASE = [
  'SUPPLY AGREEMENT',
  '1. PAYMENT TERMS',
  '1. All invoices are payable within thirty (30) days from the date of issue.',
  '2. STORAGE',
  '2. Stored goods may remain in the facility for one hundred and twenty (120) days.',
].join('\n\n');

function stage(){
  const p = buildPortal();
  p.win.promptDialog = async () => '';
  for (const k of ['persist', 'saveContract', 'renderWorkspace', 'setView', 'renderNegotiationSection', 'renderAuditSection'])
    p.win[k] = () => {};
  return p;
}

test('fe-r12 an answer refused in the background draws no red box; the same answer by hand says why', async () => {
  const p = stage(), win = p.win;
  const c = { id: 'MK-FE12B', name: 'Supply', counterparty: 'Nordkust AB', status: 'Under Review', folder: 'proc',
    fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [], redlineText: BASE, format: 'text' };
  win.negoInit(c);
  const filed = await win.negoFileProposal(c, BASE.replace('thirty (30)', 'sixty (60)'), { side: 'owner', author: 'Wanjiru Kamau' });
  const id = filed[0].id;
  assert.ok(win.negoResolve(c, id, 'accepted', { side: 'counterparty', by: 'Erik' }), 'they accepted our ask');
  c.signatures = [{ party: 'internal', name: 'Wanjiru Kamau', at: '2026-11-29T10:00:00Z' }];
  const res = { v: 1, kind: 'hati-response', id: c.id, action: 'decisions', name: 'Erik Lindqvist', comment: '',
    negoDecisions: [{ id, status: 'rejected', reply: null }], at: '2026-11-30T10:00:00Z' };
  p.log.toasts.length = 0;
  const ok = await win.applyResponse(c, res, { background: true });
  assert.equal(ok, false, 'the frozen wording takes no decision');
  assert.equal(win.negoChangeById(c, id).status, 'accepted', 'and nothing moved');
  const red = p.log.toasts.filter(t => t.kind === 'err');
  assert.equal(red.length, 0, 'the poller drew a red box about a contract nobody is looking at: ' + red.map(t => t.msg).join(' | '));
  p.log.toasts.length = 0;
  await win.applyResponse(c, res, {});
  assert.ok(p.log.toasts.some(t => t.kind === 'err' && /sign/i.test(t.msg)),
    'by hand, the reader is told the real reason (somebody has signed): ' + p.log.toasts.map(t => t.msg).join(' | '));
});
