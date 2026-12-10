'use strict';
/* THE FRESH-EYES CHECK OF 3 DEC 2026 (owner: "a deep check plus a new fresh set of eyes on all the new merged
   features the last 48 hours"): the faults it found on the server, each pinned where the server answers. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, plantContract, FIXTURES, FOLDER_A } = require('./helpers');

const page = (h, tok, init) => fetch(h.base + '/r/' + tok, init).then(async r => ({ status: r.status, text: await r.text() }));
const answer = (h, tok) => page(h, tok, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=ok' });

describe('f1419 the fresh-eyes check of 3 Dec 2026', () => {
  let h, W;
  const draftFor = async (id, words) => {
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id, name: 'Project Falcon ' + id, status: 'Draft', folder: FOLDER_A, redlineText: `<p>1. ${words}</p>`, format: 'rich', hash: null, signatures: [], signedAt: null });
    assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: k, baseVersion: 0 } })).status, 200);
    const rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Need ' + id, need: 'x', folder: FOLDER_A } })).request;
    assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'drafted', contractId: id } })).status, 200);
    return rq;
  };
  const sendCheck = async rq => {
    h.mail.reset();
    const r = await W.admin.raw('/api/intake/' + rq.id + '/check', { method: 'POST', body: {} });
    const m = h.mail.sent.find(x => /\/r\/[a-f0-9]{48}/.test(x.text));
    return { status: r.status, tok: m && /\/r\/([a-f0-9]{48})/.exec(m.text)[1] };
  };
  before(async () => { h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('1 a code-named draft is never sent to an asker not named on it', async () => {
    const rq = await draftFor('MK-G1', 'secret buyer terms');
    assert.equal((await W.admin.raw('/api/contracts/MK-G1/code-name', { method: 'PUT', body: { code: 'Bluebird', ids: [] } })).status, 200);
    const s = await sendCheck(rq);
    assert.equal(s.status, 409, 'refused at the send');
    assert.equal(s.tok, undefined, 'and no link is mailed');
  });

  test('1b a draft code-named AFTER the link went: the page shows neither its name nor its words, and takes no answer', async () => {
    const rq = await draftFor('MK-G2', 'secret seller terms');
    const s = await sendCheck(rq);
    assert.equal(s.status, 200); assert.ok(s.tok, 'CONTROL: the link went');
    assert.match((await page(h, s.tok)).text, /secret seller terms/, 'CONTROL: before the code name the asker reads the draft');
    assert.equal((await W.admin.raw('/api/contracts/MK-G2/code-name', { method: 'PUT', body: { code: 'Kestrel', ids: [] } })).status, 200);
    const p = await page(h, s.tok);
    assert.doesNotMatch(p.text, /secret seller terms|Project Falcon/);
    assert.equal((await answer(h, s.tok)).status, 404, 'no answer is taken through the wall');
  });

  test('2 the link stops when the request is declined', async () => {
    const rq = await draftFor('MK-G3', 'plain terms');
    const s = await sendCheck(rq);
    assert.equal((await page(h, s.tok)).status, 200, 'CONTROL');
    assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'declined', note: 'not now' } })).status, 200);
    assert.equal((await page(h, s.tok)).status, 404);
    assert.equal((await answer(h, s.tok)).status, 404);
  });

  test('3 an old invite or reset link stops once a password is set another way', async () => {
    const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Late Joiner', email: 'late@example.co.ke', role: 'legal' } });
    const id = made.user.id;
    h.mail.reset();
    assert.equal((await W.admin.raw('/api/users/' + id + '/invite', { method: 'POST', body: {} })).status, 200);
    const m = h.mail.sent.find(x => /#reset=/.test(x.text)); assert.ok(m, 'CONTROL: the invite went');
    const token = /#reset=([\w.]+)/.exec(m.text)[1];
    assert.equal((await W.admin.raw('/api/users/' + id + '/reset-password', { method: 'POST', body: {} })).status, 200);
    const r = await fetch(h.base + '/api/password/reset', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ token, password: 'Kiboko-Mto-Nane-9' }) });
    assert.equal(r.status, 400, 'the invite still in the mailbox sets nothing after an admin reset');
  });

  test('4 the easy passwords the check found are refused, and a good one is taken', async () => {
    for (const pw of ['Aaaaaaaa', 'aaaaaaa1', 'aaaaaaaa!', '11111111a', 'asdfasdf', 'abcd12345', '987654321a', 'abababab']) {
      const r = await W.restricted.raw('/api/password/change', { method: 'POST', body: { current: 'their-own-pass-9', password: pw } });
      assert.equal(r.status, 400, pw);
      assert.match(r.text, /too easy to guess/, pw);
    }
    const ok = await W.restricted.raw('/api/password/change', { method: 'POST', body: { current: 'their-own-pass-9', password: 'Kiboko!Mto9-cat' } });
    assert.equal(ok.status, 200, 'CONTROL: an ordinary password still passes');
  });
  test('5 a request is handed only to someone who can see its stream, and the holder reads it only through their own streams', async () => {
    const rq = (await W.admin.json('/api/intake', { method: 'POST', body: { title: 'Sales need', need: 'y', folder: 'sales' } })).request;
    assert.ok(rq && rq.id, 'CONTROL: raised');
    const r = await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'open', assignee: W.users.restricted.id } });
    assert.equal(r.status, 400, 'refused: Restricted Legal cannot see sales');
    assert.match(r.text, /cannot see that request's stream/);
    const list = await W.restricted.json('/api/intake');
    assert.ok(!(list.requests || list).some(x => x.id === rq.id), 'and they still do not see it');
  });

  test('6 no hand back on one\'s own request, at the server', async () => {
    const rq = (await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'Mine', need: 'z', folder: FOLDER_A } })).request;
    const r = await W.unrestricted.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'declined', note: 'never mind' } });
    assert.equal(r.status, 403);
    assert.equal((await W.unrestricted.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'withdrawn' } })).status, 200, 'CONTROL: withdrawing is theirs');
  });
  test('7 a new agreement not read yet files no change, even when the save leaves its mark out', async () => {
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id: 'MK-RF1', name: 'Unread One', status: 'Draft', folder: FOLDER_A, readFirst: true, redlineText: '<p>1. Words.</p>', format: 'rich', hash: null, signatures: [], signedAt: null, changes: [] });
    assert.equal((await W.admin.raw('/api/contracts/MK-RF1', { method: 'PUT', body: { contract: k, baseVersion: 0 } })).status, 200);
    const cur = await W.admin.json('/api/contracts/MK-RF1');
    const ch = { id: 'ch_x1', clauseId: 'c1', kind: 'edit', from: 'Words.', to: 'Other words.', by: 'Amina Otieno', side: 'ours', round: 1, at: new Date().toISOString() };
    const forged = Object.assign({}, cur.contract || cur, { readFirst: false, changes: [ch] });
    const r = await W.admin.raw('/api/contracts/MK-RF1', { method: 'PUT', body: { contract: forged, baseVersion: (cur.contract || cur).version || 1 } });
    assert.equal(r.status, 409, 'refused: leaving the mark out of the save does not lift it');
    const after = await W.admin.json('/api/contracts/MK-RF1');
    assert.equal((after.contract || after).readFirst, true, 'and the stored mark stands');
  });
  test('8 once one side has signed, the paper\'s filled-in answers cannot move', async () => {
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id: 'MK-FZ1', name: 'Filled One', status: 'Draft', folder: FOLDER_A, redlineText: '<p>1. Pay within [days] days.</p>', format: 'rich', hash: null,
      fills: { f1: { value: '30' } }, signatures: [{ name: 'Wanjiru Otieno', party: 'counterparty', at: new Date().toISOString(), method: 'link' }], signedAt: null });
    await plantContract(h, null, k);
    const cur = await W.admin.json('/api/contracts/MK-FZ1');
    const stored = cur.contract || cur;
    const moved = Object.assign({}, stored, { fills: { f1: { value: '90' } } });
    const r = await W.admin.raw('/api/contracts/MK-FZ1', { method: 'PUT', body: { contract: moved, baseVersion: stored._v || stored.version } });
    assert.equal(r.status, 409, 'refused: the next signer would read words the first never saw');
    const same = await W.admin.raw('/api/contracts/MK-FZ1', { method: 'PUT', body: { contract: Object.assign({}, stored, { notes: 'x' }), baseVersion: stored._v || stored.version } });
    assert.notEqual(same.status, 500, 'CONTROL: a save that leaves the answers alone is not refused for them');
  });
});
