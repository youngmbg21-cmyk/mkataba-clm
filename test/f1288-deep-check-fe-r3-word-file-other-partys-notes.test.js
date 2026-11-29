/* DEEP CHECK ROUND 3 — fresh eyes — the Word file for one outside party carries another party's notes.
   Run: node --test --test-reporter=spec test/f1288-deep-check-fe-r3-word-file-other-partys-notes.test.js

   THE PROMISE (P3; the rooms, Young ruled 3 Oct 2026): a note written in one outside party's room reaches
   only that party — link GET, live pings, emails, Word files, history.
   THE FAULT: the Word file (wordTrackedFile → wordCommentsOf, js/views/contract.js) turns notes into Word
   comments by asking negoRoomNotes(…, 'external', …), and 'external' means EVERY outside room
   ("callers … mean everything that has left the building"). The send's Word channel (js/core.js) passes no
   party at all. So on a contract with two outside parties, the .docx mailed to party B carries the notes
   written to party A as real Word comments — the exact leak the 3 Oct room wall closed on the link copy
   (buildSharePayload's _shThreadRoom) and on the server (contractMessages).
   FAILS today. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildPortal } = require('./portalworld');

const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.',
  '2. PAYMENT', '2. All invoices are payable within thirty days.'].join('\n');

test('the Word file sent to one party carries only that party\'s notes ', () => {
  const { win } = buildPortal();
  const c = { id: 'MK-R3W', name: 'Supply Agreement', counterparty: 'Alpha Ltd', status: 'Under Review', folder: 'proc',
    redlineText: BODY, format: 'text', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    parties: [{ id: 'p_us', name: 'Highland Corporate Ltd', side: 'ours' },
      { id: 'p_a', name: 'Alpha Ltd', side: 'theirs', involvement: 'negotiate' },
      { id: 'p_b', name: 'Beta Ltd', side: 'theirs', involvement: 'negotiate' }],
    thread: [
      { id: 'n1', visibility: 'shared', partyId: 'p_a', who: 'Amina', side: 'owner', at: '2026-11-20T10:00:00Z',
        text: 'ALPHA ONLY: we can move on price for you', anchor: { clauseId: 'x', quote: 'deliver the goods monthly' } },
      { id: 'n2', visibility: 'shared', partyId: 'p_b', who: 'Amina', side: 'owner', at: '2026-11-20T10:05:00Z',
        text: 'BETA ONLY: please confirm the dates', anchor: { clauseId: 'y', quote: 'payable within thirty days' } },
    ] };
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id });
  win.getContract = id => (id === c.id ? c : null);
  assert.equal(typeof win.wordCommentsOf, 'function', 'stage: the Word comments reader');
  assert.ok(win.partiesMulti(c), 'fixture: two outside parties');

  /* the send's own call (js/core.js) names the party the screen chose (fixed: R3-3) */
  const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
  assert.match(CORE, /const wo=\{ side:'owner', hiddenIds:\[\.\.\.shareHeldBackIds\(c, \{\}\)\], partyId:\(wPick&&wPick\.id\)\|\|'' \};/,
    'the Word channel names the party the file is for');
  const texts = win.wordCommentsOf(c, 'owner', { hiddenIds: [], partyId: 'p_b' }).map(x => x.text);
  assert.ok(texts.some(t => /BETA ONLY/.test(t)), 'control: party B\'s own note is a comment');
  assert.ok(!texts.some(t => /ALPHA ONLY/.test(t)), 'party A\'s note rides the Word file meant for party B');
  /* and a file naming no party is the first outside party's, as a link naming none is */
  const first = win.wordCommentsOf(c, 'owner', { hiddenIds: [] }).map(x => x.text);
  assert.ok(first.some(t => /ALPHA ONLY/.test(t)) && !first.some(t => /BETA ONLY/.test(t)), 'no party named: the first party\'s room only');
});
