'use strict';
/* f1363 — A LINK-SPELLED NAME, EVERY DOOR (new-changes check G1, 1 Dec 2026; #1100 / #1102).
   #1100 shows a stored "Acquisition%20of%20Falcon" as "Acquisition of Falcon" on every screen; #1102 writes it as words
   in every email. Three doors were left behind:
   (1) THE CODE-NAME WALL knew a confidential deal's real name only in its STORED spelling. The page now writes the
       name as words, so a line the page builds (Share the calendar) carried "Acquisition of Falcon" past the mask to a
       colleague outside the deal's list. Serious (who must not see). The wall now knows every spelling the name is
       shown in (cnMap `real`).
   (2) THE ONE SEARCH indexed the stored spelling ("20of", "20falcon"), so the name a person sees could not be found,
       and its hits said the link spelling. Indexed as words now, the stored spelling beside it; hits say words.
   (3) THE OTHER SIDE'S STATUS PAGE (and every letter's name, srvTheirNameOf) said the stored spelling.
   Red at the parent: (1) the outsider's mail names the deal; (2) "Falcon acquisition" finds nothing; (3) the page
   says "%20". */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

describe('f1363 — a link-spelled name is words at every door, and the wall knows both spellings', () => {
  let h, W;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  before(async () => {
    h = await H.startHatiWithMail({}, { HATI_AGENTS_AUTO: 'off' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
    const me = (await W.admin.json('/api/bootstrap')).me;
    await W.admin.json('/api/contracts/FAL-1', { method: 'PUT', body: { baseVersion: 0, contract: Object.assign(
      H.fixtureContract('FAL-1', 'Acquisition%20of%20Falcon', 'Falcon Holdings Ltd', H.FOLDER_A, 900000, 'Under Review'), { owner: { id: me.id, name: me.name } }) } });
    await W.admin.json('/api/contracts/LNK-2', { method: 'PUT', body: { baseVersion: 0, contract: Object.assign(
      H.fixtureContract('LNK-2', 'Harbour%20Cranes%20Lease', 'Mombasa Port Services', H.FOLDER_A, 50000, 'Under Review'), { owner: { id: me.id, name: me.name } }) } });
  });
  after(async () => { if (h) await h.stop(); });

  test('(1) a code-named deal\'s real name, written as words by the page, never reaches a colleague outside its list', async () => {
    await W.admin.json('/api/contracts/FAL-1/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
    h.mail.reset();
    const r = await W.admin.raw('/api/calendar/share', { method: 'POST', body: { toId: W.users.unrestricted.id, note: '',
      lines: ['2027-01-10 · Ends — Acquisition of Falcon (FAL-1) · in 40 days'], ids: ['FAL-1'] } });
    assert.equal(r.status, 200, r.text);
    await wait(300);
    const got = h.mail.sent.filter(m => m.to === 'everything@example.co.ke');
    assert.ok(got.length, 'the calendar went');
    const all = got.map(m => String(m.subject) + '\n' + String(m.text) + '\n' + String(m.html || '')).join('\n');
    assert.doesNotMatch(all, /Acquisition of Falcon/, 'the real name, as words, is hidden from someone outside the list');
    assert.match(all, /Project Falcon/, 'the code name stands in its place');
    await W.admin.json('/api/contracts/FAL-1/code-name', { method: 'PUT', body: { code: '' } });
  });

  test('(2) the one search finds the name by the words a person sees, and says it as words', async () => {
    const s = await W.admin.json('/api/hati-search?q=' + encodeURIComponent('harbour cranes') + '&kinds=contract');
    const hit = (s.hits || []).find(x => x.contractId === 'LNK-2');
    assert.ok(hit, 'found by the words on the screen: ' + JSON.stringify(s.hits || []).slice(0, 300));
    assert.equal(hit.title, 'Harbour Cranes Lease');
    assert.equal(hit.contractName, 'Harbour Cranes Lease');
    const s2 = await W.admin.json('/api/hati-search?q=' + encodeURIComponent('Harbour%20Cranes') + '&kinds=contract');
    assert.ok((s2.hits || []).some(x => x.contractId === 'LNK-2'), 'the stored spelling still finds it');
  });

  test('(3) the other side\'s status page names the deal in words', async () => {
    const st = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'status',
      purposeChosen: 'status', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), contract: { id: 'LNK-2' } },
      recipient: { name: 'Port Ops', email: 'ops@port.example' }, channel: 'link', purpose: 'status', expiryDays: 14 } });
    const token = st && st.token;
    assert.ok(token, 'a status link: ' + JSON.stringify(st).slice(0, 300));
    const page = await h.client('them').raw('/deal/' + encodeURIComponent(token));
    assert.equal(page.status, 200, page.text.slice(0, 200));
    assert.doesNotMatch(page.text, /Harbour%20Cranes/);
    assert.match(page.text, /Harbour Cranes Lease/);
  });
});
