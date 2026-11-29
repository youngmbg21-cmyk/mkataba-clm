/* On a non-first party's OWN page (their seat), the Word download (portal.js exportWordTracked, no partyId) now
   asks room 'p:<FIRST party>' — and the channel messages their server serves now keep partyId (negoMergedThread),
   so every note in their own room is dropped from their own Word file. Before R3-3 the room was 'external'. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPortal } = require('./portalworld');
const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.'].join('\n');
test('party B\'s own note is in party B\'s own Word download', () => {
  const { win } = buildPortal();
  const c = { id: 'MK-PB', name: 'Supply', counterparty: 'Alpha Ltd', status: 'Under Review', folder: 'proc',
    redlineText: BODY, format: 'text', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    parties: [{ id: 'p_us', name: 'Us', side: 'ours' },
      { id: 'p_a', name: 'Alpha Ltd', side: 'theirs', involvement: 'negotiate' },
      { id: 'p_b', name: 'Beta Ltd', side: 'theirs', involvement: 'negotiate' }] };
  /* what GET /api/shares/:token serves Beta's link: Beta's room only, each row with its partyId */
  const msgs = [{ id: 1, side: 'counterparty', author: 'Bo at Beta', topic: win.negoTopicFor(null), body: 'BETA OWN NOTE',
    at: '2026-11-20T10:00:00Z', partyId: 'p_b', meta: { id: 'm1', anchor: { clauseId: 'x', quote: 'deliver the goods monthly' } } }];
  win.PORTAL_MODE = true;
  win.PORTAL_OPTS = { messages: msgs, payload: { party: { id: 'p_b' } } };
  const texts = win.wordCommentsOf(c, 'counterparty', {}).map(x => x.text);
  assert.ok(texts.some(t => /BETA OWN NOTE/.test(t)), 'Beta\'s own note is missing from Beta\'s own Word file: ' + JSON.stringify(texts));
});
