/* Every field buildSharePayload emits survives srvShareEnvelope (deep key comparison). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('fs');
const { buildPortal } = require('./portalworld');
const SRC = fs.readFileSync(path.join(__dirname, '..') + '/server/server.js', 'utf8');
const a = SRC.indexOf('const shxObj = ');
const b = SRC.indexOf("app.post('/api/shares', auth");
const env = new Function(SRC.slice(a, b) + '; return srvShareEnvelope;')();
const paths = (o, p = '', out = new Set()) => {
  if (Array.isArray(o)) { o.forEach(x => paths(x, p + '[]', out)); return out; }
  if (o && typeof o === 'object') { for (const k of Object.keys(o)) { if (o[k] === undefined) continue; out.add(p + '.' + k); paths(o[k], p + '.' + k, out); } }
  return out;
};
test('nothing buildSharePayload puts on a copy is dropped by the server allow-list', async () => {
  const { win } = buildPortal();
  const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.', '2. PAY', '2. Pay in thirty days.'].join('\n');
  const c = { id: 'MK-E1', name: 'Supply', counterparty: 'Kabras', status: 'Under Review', folder: 'proc', template: 'X',
    redlineText: BODY, format: 'text', fields: { a: 1 }, metadata: {}, audit: [], versions: [], comments: [], value: 5, valueType: 'standard',
    fills: { f1: 'x' }, contractNo: 'C-1', source: 'upload',
    signatures: [{ party: 'first', name: 'Amina', title: 'CEO', at: '2026-11-01', form: 'drawn', email: 'a@x', image: 'data:x' }],
    rounds: [{ n: 1, at: '2026-10-01', by: 'X', status: 'done', comment: 'c', blockDecisions: [{ id: 'b', decision: 'y', before: 'a', after: 'b', note: 'n', reply: 'r' }], resolution: { decision: 'd', at: 't', comment: 'cc' } }],
    templateForm: { templateId: 't', templateVersionId: 'v', templateName: 'n', versionNumber: 1, blocks: [], fields: [], values: { a: '1' } } };
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id });
  win.getContract = id => (id === c.id ? c : null);
  win.negoInit(c);
  c.changes.push({ id: 'CHG-1', clauseId: 'c1', clauseLabel: '2. PAY', type: 'edit', changeType: 'modify', afterClauseId: 'c0', headingText: 'h', bodyHtml: '<p>b</p>',
    ops: [{ op: 'del', text: 'thirty' }, { op: 'ins', text: 'ninety' }], oldText: 'o', newText: 'n', hash: 'hh', hashV: 2, prevChangeHash: 'pp', seq: 1,
    status: 'countered', counteredBy: 'CHG-2', needsReview: true, needsReviewWhy: 'w', author: 'Amina', authorSide: 'owner', createdAt: '2026-11-01', roundN: 1,
    summary: 's', resolvedAt: 't', revisions: [{}] });
  c.changes.push({ id: 'CHG-2', clauseId: 'c1', status: 'pending', authorSide: 'owner', author: 'Amina', createdAt: '2026-11-02', bundle: [{ id: 'CHG-1', was: 'pending' }] });
  const x = (c.changes || [])[0]; if (!x) throw new Error("no change: " + JSON.stringify(c.changes));
  x.thread = [{ who: 'A', side: 'owner', visibility: 'shared', at: 't', text: 'hi' }];
  x.why = 'w'; x.reply = 'r'; x.withdrawn = { by: 'b', side: 'owner', at: 't' }; x.counterOf = 'q'; x.replacement = true;
  x.bundle = [{ id: 'z', was: 'pending' }];
  c.negotiation.ready = { owner: 't' };
  const p = win.buildSharePayload(c, 'h', { org: 'Us', sharedBy: 'Amina' }, { purpose: 'negotiate' });
  const before = paths(JSON.parse(JSON.stringify(p)));
  const after = paths(JSON.parse(JSON.stringify(env(JSON.parse(JSON.stringify(p)), c))));
  console.log('PATHS', before.size, [...before].filter(k=>k.includes('changes')).length, [...before].filter(k=>k.includes('signatures')||k.includes('templateForm')||k.includes('rounds')).join(' '));
  const lost = [...before].filter(k => !after.has(k));
  assert.deepEqual(lost, [], 'dropped by the allow-list: ' + lost.join(', '));
});
