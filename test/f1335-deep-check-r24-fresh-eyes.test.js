'use strict';
/* f1335 — DEEP CHECK ROUND 24, FRESH EYES (separate reviewer, 30 Nov 2026): Jambo's ways around HaTi.

   FE24-1 (Serious): Discover's two by-contract reads, GET /api/columns/facts/:cid and GET /api/columns/unusual/:cid,
     named the contract in a path the code-name front door did not read (only /contracts/:id), and colContract asked
     the streams but never the code name. An admin (or anyone in the stream) outside a confidential deal's list got its
     company-fact answers back — the answer, the quoted wording, the other side's name in it.
   FE24-2 (Medium): a book-wide watch's last hit (`fired`) — for a company fact, the answer and the quoted wording — was
     still served by GET /api/me/watches after that contract left the person's streams (or became a confidential deal
     they are outside of).
   Both fail on origin/main 6fc822eb8. Run: node --test test/f1335-deep-check-r24-fresh-eyes.test.js */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A, FOLDER_B } = require('./helpers');

const BODY = ['DISTRIBUTION AGREEMENT', '', 'This agreement is made between Highland Corporate Ltd and Carrevale Kenya.', '', '1 Law', '',
  'This agreement is governed by the laws of Kenya and any dispute goes to the courts of Nairobi.', '', '2 Notice', '',
  'Either side may end it on thirty days notice in writing to the other side at its address.'].join('\n');
const REAL = 'Exclusive Distribution — Carrevale Kenya', PARTY = 'Carrevale Kenya';
const RISK = 'LEASE\n\n1 Liability\n\nNothing in this lease limits the liability of the tenant for any loss whatsoever arising.\n';
let h, W;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [], contracts: [
    { ...fixtureContract('FAL-1', REAL, PARTY, FOLDER_B, 9e8, 'Under Review', BODY), owner: null },
    fixtureContract('RSK-1', 'Risky Lease — Acme', 'Acme', FOLDER_A, 1e6, 'Under Review', RISK),
    fixtureContract('OTH-1', 'Shelf placement — Swiftmart', 'Swiftmart', FOLDER_A, 2e6, 'Signed', BODY.replace(/Carrevale Kenya/g, 'Swiftmart')),
  ] });
  const c = await W.admin.json('/api/contracts/FAL-1'); const v = c._v; delete c._v;
  c.owner = { id: W.users.unrestricted.id, name: W.users.unrestricted.name };
  await W.admin.json('/api/contracts/FAL-1', { method: 'PUT', body: { contract: c, baseVersion: v } });
});
after(async () => { if (h) await h.stop(); });

describe('FE24-1 a confidential deal\'s Discover answers stay behind its code name', () => {
  test('the facts and the unusual read refuse an outsider; the person on the list still reads them', async () => {
    const r = await W.unrestricted.json('/api/ai/column', { method: 'POST', body: { question: 'Which law governs it?', name: 'Law', ids: ['FAL-1', 'OTH-1'] } });
    assert.equal(r.answers['FAL-1'].found, true);
    await W.admin.json('/api/columns/' + r.ask.id, { method: 'PUT', body: { fact: true } });
    const cn = await W.unrestricted.raw('/api/contracts/FAL-1/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
    assert.equal(cn.status, 200);
    for (const path of ['/api/columns/facts/FAL-1', '/api/columns/unusual/FAL-1']) {
      const out = await W.admin.raw(path);
      assert.notEqual(out.status, 200, path + ' is refused to an admin outside the list');
      assert.ok(!String(out.text).includes(PARTY), path + ' never names the party');
      assert.ok(!String(out.text).includes('governed by the laws'), path + ' never quotes the wording');
    }
    const mine = await W.unrestricted.json('/api/columns/facts/FAL-1');
    assert.equal(mine.facts[0].answer.found, true, 'the person on the list still reads it');
  });
});

describe('FE24-2 what a watch last told is read through today\'s walls', () => {
  test('a company fact\'s hit on a contract that left the person\'s streams is no longer served', async () => {
    const r = await W.admin.json('/api/ai/column', { method: 'POST', body: { question: 'Is our liability capped?', name: 'Cap', ids: ['OTH-1'] } });
    await W.admin.json('/api/columns/' + r.ask.id, { method: 'PUT', body: { fact: true } });
    const wt = await W.restricted.json('/api/me/watches', { method: 'POST', body: { kind: 'answer', params: { askId: r.ask.id } } });
    await new Promise(res => setTimeout(res, 15));
    await W.restricted.json('/api/ai/column', { method: 'POST', body: { question: 'Is our liability capped?', name: 'Cap', ids: ['RSK-1'] } });
    await W.admin.json('/api/watches/run', { method: 'POST', body: {} });
    const g1 = (await W.restricted.json('/api/me/watches')).watches.find(w => w.id === wt.watch.id);
    assert.equal(g1.fired && g1.fired.cid, 'RSK-1', 'told while it is theirs');
    assert.equal(g1.unseen, true);
    const c = await W.admin.json('/api/contracts/RSK-1'); const v = c._v; delete c._v; c.folder = FOLDER_B;
    assert.equal((await W.admin.raw('/api/contracts/RSK-1', { method: 'PUT', body: { contract: c, baseVersion: v } })).status, 200);
    const g2 = await W.restricted.raw('/api/me/watches');
    assert.ok(!g2.text.includes('Nothing in this lease limits'), 'the quoted wording is gone');
    const w2 = g2.json.watches.find(w => w.id === wt.watch.id);
    assert.ok(w2, 'the watch itself stays');
    assert.equal(w2.fired, null, 'its last hit is not shown');
    assert.equal(w2.unseen, false, 'nor rung on the bell');
  });
});
