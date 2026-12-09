/* The outward history Word file still prints OUR author's aside (ch.note) as "Why they asked: …" —
   historyPayload and buildSharePayload both wall `note` to the counterparty's own (negoReasonOf falls back to note). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPortal } = require('./portalworld');
const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.'].join('\n');
test('our internal aside on a change is not in the outward history file', async () => {
  const { win } = buildPortal();
  const c = { id: 'MK-N1', name: 'Supply', counterparty: 'Kalimo', status: 'Under Review', folder: 'proc',
    redlineText: BODY, format: 'text', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [] };
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id });
  win.getContract = id => (id === c.id ? c : null);
  win.negoInit(c);
  const sup = win.negoClauseList(c)[0];
  await win.negoEditClause(c, sup.clauseId, String(sup.bodyHtml).replace('monthly', 'weekly'));
  const x = win.negoChanges(c)[0];
  x.authorSide = 'owner'; x.author = 'Amina'; x.why = null; x.note = 'WALKAWAY-do-not-concede-below-weekly';
  const out = await win.docxExtract((await win.wordHistoryFile(c, { outward: true, hiddenIds: [] })).bytes);
  assert.ok(!/WALKAWAY/.test(out.text), 'our internal note is printed in the file sent to the other side');
});
