'use strict';
/* f1362 — FRESH EYES ON G1 (new-changes check, 1 Dec 2026; #1100 / #1102 and the finder's f1360).
   (1) AN EVENT STREAM IS AN ANSWER TOO: the code-name wall (cnFrontDoor) masks every res.json, but Jambo's streamed
       answer (/api/ai/chat/stream, the one the page uses) and Discover's streamed reads leave by res.write. A deal's
       real name in the answer — in either spelling — reached a colleague outside its list. Serious (who must not).
   (2) THE CONTRACTS SPREADSHEET names a link-spelled contract in words, as every screen does (the stored name kept).
   (3) THE PHONE'S ALERT names it in words too (pushAbout).
   Red at the parent: (1) the streamed answer says "Acquisition of Falcon"; (2) the file says "Harbour%20Cranes";
   (3) pushAbout reads the stored name raw. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');

describe('f1362 — the streamed answer keeps the code name; files and alerts say names in words', () => {
  let h, W, ai;
  before(async () => {
    ai = await H.startScriptedAi();
    h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await H.seedWorkspace(h, { approvalRules: [] });
    const me = (await W.admin.json('/api/bootstrap')).me;
    await W.admin.json('/api/contracts/FAL-1', { method: 'PUT', body: { baseVersion: 0, contract: Object.assign(
      H.fixtureContract('FAL-1', 'Acquisition%20of%20Falcon', 'Falcon Holdings Ltd', H.FOLDER_A, 900000, 'Under Review'), { owner: { id: me.id, name: me.name } }) } });
    await W.admin.json('/api/contracts/LNK-2', { method: 'PUT', body: { baseVersion: 0, contract: Object.assign(
      H.fixtureContract('LNK-2', 'Harbour%20Cranes%20Lease', 'Mombasa Port Services', H.FOLDER_A, 50000, 'Under Review'), { owner: { id: me.id, name: me.name } }) } });
    const cn = await W.admin.json('/api/contracts/FAL-1/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
    assert.ok(cn && !cn.error, 'the code name is set: ' + JSON.stringify(cn).slice(0, 200));
  });
  after(async () => { if (h) await h.stop(); if (ai) await ai.stop(); });

  const finalOf = text => { const m = [...String(text || '').matchAll(/event: final\ndata: (.*)\n/g)].pop(); return m ? JSON.parse(m[1]) : null; };

  test('(1) a colleague outside the list reads the code name in Jambo\'s streamed answer, in both spellings', async () => {
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: {
      answer: 'Acquisition of Falcon closes next month; the file is "Acquisition%20of%20Falcon".', citations: [] } }]);
    const r = await W.unrestricted.raw('/api/ai/chat/stream', { method: 'POST', body: { messages: [{ role: 'user', content: 'what closes next month' }] } });
    assert.equal(r.status, 200, String(r.text).slice(0, 200));
    const fin = finalOf(r.text);
    assert.ok(fin && typeof fin.answer === 'string', 'a final answer: ' + String(r.text).slice(0, 300));
    assert.doesNotMatch(r.text, /Acquisition of Falcon|Acquisition%20of%20Falcon/, 'no spelling of the real name in the stream');
    assert.match(fin.answer, /Project Falcon/, 'the code name in its place');
  });

  test('(1b) the person named on the deal still reads its name', async () => {
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: { answer: 'Acquisition of Falcon closes next month.', citations: [] } }]);
    const r = await W.admin.raw('/api/ai/chat/stream', { method: 'POST', body: { messages: [{ role: 'user', content: 'what closes next month' }] } });
    assert.match(finalOf(r.text).answer, /Acquisition of Falcon/);
  });

  test('(2) the contracts spreadsheet names a link-spelled contract in words', async () => {
    const r = await W.admin.raw('/api/export/contracts.csv');
    assert.equal(r.status, 200);
    assert.doesNotMatch(r.text, /Harbour%20Cranes/);
    assert.match(r.text, /Harbour Cranes Lease/);
  });

  test('(2b) Hand over their work lists a link-spelled contract in words', async () => {
    const me = (await W.admin.json('/api/bootstrap')).me;
    const H2 = await W.admin.json('/api/users/' + me.id + '/holdings');
    const it = (H2.items || []).find(x => x.kind === 'contract' && x.ref === 'LNK-2');
    assert.ok(it, 'the contract they hold: ' + JSON.stringify(H2).slice(0, 300));
    assert.equal(it.name, 'Harbour Cranes Lease');
  });

  test('(3) the phone\'s alert names the contract in words', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server/server.js'), 'utf8');
    const a = src.indexOf('function pushAbout(c)');
    assert.ok(a > 0);
    assert.match(src.slice(a, src.indexOf('\n', a)), /mailNameDecoded\(/);
  });
});
