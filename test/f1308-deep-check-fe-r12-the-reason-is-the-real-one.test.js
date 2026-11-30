/* DEEP CHECK ROUND 12 — fresh eyes (separate reviewer, 30 Nov 2026). Run: node --test test/f1308-deep-check-fe-r12-the-reason-is-the-real-one.test.js
   THE PROMISE: a filing that changes nothing files nothing, a new clause with no wording files nothing — and a
   refusal gives the real reason for this attempt.
   THE FAULT: the funnel turned both of those away with no reason, so their link's wording that already stood on the
   clause (or a new clause with no words) was written into the contract's history, for good, as "could NOT be matched
   to a clause on this contract", and the owner was told it "does not match any clause" — the clause matched exactly. */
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
const contract = () => ({ id: 'MK-FE12C', name: 'Supply', counterparty: 'Nordkust AB', status: 'Under Review', folder: 'proc',
  fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [], redlineText: BASE, format: 'text' });

test('fe-r12 the funnel says why it filed nothing: nothing changed, or a new clause with no wording', async () => {
  const { win } = stage();
  const c = contract(); win.negoInit(c);
  const cl = win.negoClauseList(c).find(x => /thirty/.test(x.text));
  assert.equal(await win.negoFileChange(c, { clauseId: cl.clauseId, changeType: 'modify', oldText: cl.text, newText: cl.text },
    { side: 'counterparty', author: 'Erik', quiet: true, via: 'their link' }), null);
  assert.ok(win.negoLastRefusal, 'a no-op is refused with its reason');
  assert.doesNotMatch(String(win.negoLastRefusal), /match/i);
  assert.equal(await win.negoFileChange(c, { clauseId: 'new-1', changeType: 'insertClause', oldText: '', newText: '  ', headingText: 'Governing law' },
    { side: 'counterparty', author: 'Erik', quiet: true, via: 'their link' }), null);
  assert.ok(win.negoLastRefusal, 'an empty new clause is refused with its reason');
});

test('fe-r12 their wording that already stands is never recorded as "could not be matched to a clause"', async () => {
  const { win, log } = stage();
  const c = contract(); win.negoInit(c);
  const cl = win.negoClauseList(c).find(x => /thirty/.test(x.text));
  const res = { v: 1, kind: 'hati-response', id: c.id, action: 'decisions', name: 'Erik Lindqvist', comment: '', negoDecisions: [],
    negoProposed: [{ id: 'CHG-001', clauseId: cl.clauseId, changeType: 'modify', oldText: cl.text, newText: cl.text }], at: '2026-11-30T10:00:00Z' };
  await win.applyResponse(c, res, {});
  const trail = (c.audit || []).map(e => e.detail || e.text || '').join(' | ');
  assert.doesNotMatch(trail, /could NOT be matched/, 'the clause matched; the trail must say the real reason: ' + trail);
  assert.ok(!log.toasts.some(t => /does not match any clause/.test(t.msg)), 'nor the owner be told it matched nothing: ' + log.toasts.map(t => t.msg).join(' | '));
});

/* THE RECORD KEEPS ENGLISH ("a label that is also a RECORD keeps English"): the reason their wording was not filed is
   written into the contract's permanent history — in the language of whoever's browser happened to apply it, so the
   same history read Swedish on one line and English on the next. The reader is still told in their own language. */
test('fe-r12 the reason written into the history is English; the reader is told in theirs', async () => {
  const { win, log } = stage();
  /* the stage is an opaque origin, where the browser's storage throws: a small one stands in, so a language is kept */
  const m = new Map();
  Object.defineProperty(win, 'localStorage', { configurable: true, value: {
    getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } });
  win.langSet('sv', { quiet: true, local: true, repaint: false });
  try {
    const c = contract(); win.negoInit(c);
    const cl = win.negoClauseList(c).find(x => /thirty/.test(x.text));
    c.signatures = [{ party: 'internal', name: 'Wanjiru Kamau', at: '2026-11-29T10:00:00Z' }];
    const res = { v: 1, kind: 'hati-response', id: c.id, action: 'decisions', name: 'Erik Lindqvist', comment: '', negoDecisions: [],
      negoProposed: [{ id: 'CHG-001', clauseId: cl.clauseId, changeType: 'modify', oldText: cl.text, newText: cl.text.replace('thirty (30)', 'ninety (90)') }],
      at: '2026-11-30T10:00:00Z' };
    await win.applyResponse(c, res, {});
    const line = (c.audit || []).map(e => e.detail || e.text || '').find(x => /could not be filed/.test(x)) || '';
    assert.match(line, /Somebody has already signed this contract/, 'the history keeps the English reason: ' + line);
    assert.ok(log.toasts.some(t => /undertecknat/.test(t.msg)), 'the reader is told in Swedish: ' + log.toasts.map(t => t.msg).join(' | '));
  } finally { win.langSet('en', { quiet: true, local: true, repaint: false }); }
});
