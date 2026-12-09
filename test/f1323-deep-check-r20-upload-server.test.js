'use strict';
/* f1323 — DEEP CHECK ROUND 20: UPLOAD AND READING THE PAPER, ON THE SERVER (found 30 Nov 2026, auto pilot). Each test
   here failed on the code the round started from (origin/main); the round's fixes turn them green.
   R20-3 a file's bytes are walled like the contract that holds them (fileInScope) — but ANY contract naming the file
         id opened it: a member who saved a draft in their own stream naming another stream's file id read that file,
         and deleting their draft DELETED the other stream's file (the original of somebody else's contract).
   R20-4 the storage ceiling (STORAGE_MAX_MB) refuses a new file on POST /api/files — and a contract saved with the
         file's bytes inside its own record (the page's fall-back when the file store refused) was taken past it. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

const DATA = 'data:text/plain;base64,' + Buffer.from('THIS AGREEMENT is made between the parties. '.repeat(20)).toString('base64');

describe('f1323 round 20 on the server: the file is walled like its contract', () => {
  let h, W;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test("R20-3a a save may not name a file in a stream the saver cannot open", async () => {
    /* the admin files an upload in stream B; its file id lives on that record alone */
    const f = await W.admin.json('/api/files', { method: 'POST', body: { name: 'b.txt', mime: 'text/plain', dataUrl: DATA } });
    await H.plantContract(h, W.admin, { ...H.fixtureContract('MK-R20-B', 'Stream B upload R20', 'Navira Supermarkets', H.FOLDER_B, 0, 'Draft', ''),
      source: 'upload', upload: { fileName: 'b.txt', mime: 'text/plain', fileId: f.id, extractedText: 'x', textChars: 1 } });
    const rd = await W.restricted.raw('/api/files/' + f.id);
    assert.equal(rd.status, 404, 'the restricted member cannot open stream B\'s file');
    /* the restricted member names that id on a draft of their own stream */
    const mine = { ...H.fixtureContract('MK-R20-A', 'My draft R20', 'Kalimo Sugar', H.FOLDER_A, 0, 'Draft', ''),
      source: 'upload', upload: { fileName: 'b.txt', mime: 'text/plain', fileId: f.id, extractedText: 'x', textChars: 1 } };
    const put = await W.restricted.raw('/api/contracts/MK-R20-A', { method: 'PUT', body: { contract: mine, baseVersion: 0 } });
    assert.ok(put.status >= 400, 'a save naming a file the saver may not open is refused (got ' + put.status + ')');
    const rd2 = await W.restricted.raw('/api/files/' + f.id);
    assert.equal(rd2.status, 404, 'and the file stays out of their reach');
  });

  test("R20-3b deleting a draft never deletes a file another contract holds", async () => {
    const f = await W.admin.json('/api/files', { method: 'POST', body: { name: 'b2.txt', mime: 'text/plain', dataUrl: DATA } });
    await H.plantContract(h, W.admin, { ...H.fixtureContract('MK-R20-B2', 'Stream B upload R20b', 'Navira Supermarkets', H.FOLDER_B, 0, 'Draft', ''),
      source: 'upload', upload: { fileName: 'b2.txt', mime: 'text/plain', fileId: f.id, extractedText: 'x', textChars: 1 } });
    /* a draft naming the same id (planted, as an old record could be) */
    const mine = { ...H.fixtureContract('MK-R20-A2', 'My draft R20b', 'Kalimo Sugar', H.FOLDER_A, 0, 'Draft', ''),
      source: 'upload', upload: { fileName: 'b2.txt', mime: 'text/plain', fileId: f.id, extractedText: 'x', textChars: 1 } };
    await H.plantContract(h, null, mine);
    const del = await W.restricted.raw('/api/contracts/MK-R20-A2', { method: 'DELETE' });
    assert.equal(del.status, 200, 'their own draft is deleted');
    const still = await W.admin.raw('/api/files/' + f.id);
    assert.equal(still.status, 200, "stream B's original is still on the server");
  });
});

describe('f1323 round 20 on the server: the storage ceiling holds for a file inside a record', () => {
  let h, W;
  before(async () => {
    h = await H.startHati({ STORAGE_MAX_MB: '0.002' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R20-4 a new record carrying the file bytes inline is held to the same ceiling as POST /api/files', async () => {
    const big = 'data:text/plain;base64,' + Buffer.from('Words of a long agreement. '.repeat(400)).toString('base64');
    const pf = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'big.txt', mime: 'text/plain', dataUrl: big } });
    assert.equal(pf.status, 413, 'the file store refuses it: storage is full');
    const c = { ...H.fixtureContract('MK-R20-IN', 'Inline bytes R20', 'Kalimo Sugar', H.FOLDER_A, 0, 'Draft', ''),
      source: 'upload', upload: { fileName: 'big.txt', mime: 'text/plain', dataUrl: big, extractedText: 'x', textChars: 1 } };
    const put = await W.admin.raw('/api/contracts/MK-R20-IN', { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    assert.equal(put.status, 413, 'the same bytes inside a record are refused too (got ' + put.status + ')');
  });
});
