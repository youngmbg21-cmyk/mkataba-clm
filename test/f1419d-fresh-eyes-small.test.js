'use strict';
/* f1419d — THE FRESH-EYES CHECK OF 3 DEC 2026, THE SMALLER FAULTS. AT THE PARENT every check below fails.
   WHO MUST NOT: the person who asked a request never answers it — not by an admin's hand-over, nor as its lane's owner. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHatiWithMail, seedWorkspace, FOLDER_A } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const fnOf = (src, name) => { const i = src.search(new RegExp('(?:async )?function ' + name + '\\(')); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 2); };

describe('f1419d the server', () => {
  let h, W;
  before(async () => { h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });
  test('1 an admin cannot hand a request to the person who asked it', async () => {
    const rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Need a supply deal', need: 'x', folder: FOLDER_A } })).request;
    assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'open', assignee: W.users.unrestricted.id } })).status, 200);
    const raw = await W.admin.raw('/api/users/' + W.users.unrestricted.id + '/handover', { method: 'POST', body: { to: W.users.restricted.id } });
    const r = raw.json;
    assert.ok(!(r.moved || []).some(x => x.kind === 'request' && x.ref === String(rq.id)), 'not moved to the asker');
    assert.ok(r.refused.some(x => x.kind === 'request' && x.ref === String(rq.id) && /asked for this request/.test(x.why)), 'and said why');
    const list = await W.admin.json('/api/intake');
    const now = (list.requests || list).find(x => String(x.id) === String(rq.id));
    assert.equal(String(now.assigneeId || now.assignee_id || (now.assignee && now.assignee.id) || ''), String(W.users.unrestricted.id), 'it stays where it was');
  });
});

describe('f1419d the reading', () => {
  test('2 a lane never drafts for the person who asked', () => {
    const f = fnOf(R('server/server.js'), 'srvLaneOwnerFor');
    assert.match(f, /const may = u => \(!asker \|\| String\(u\.id\) !== asker\) && inScope\(folderScopeFor\(u\), folder\);/);
  });
  test('3 Jambo\'s "Signed" filter and his "ending" read as each row reports', () => {
    const S = R('server/server.js');
    assert.match(S, /if \(filter\.status\) cs = cs\.filter\(c => srvStatusOf\(c\) === filter\.status\);/);
    assert.match(fnOf(S, 'copilotCardOf'), /parentId: c\.parentId \|\| '', relation: c\.relation \|\| '',/);
    assert.match(R('js/views/intelligence.js'), /status:\(\(typeof contractStatusOf==='function'\)\?contractStatusOf\(c\):c\.status\)\|\|''/);
  });
  test('4 one sentence fills only rows with a box: the signers\' row is left to its own door', () => {
    const PD = R('js/paperdesk.js');
    assert.match(PD, /function pd2FormAskRows\(\)\{ return pd2FormOwedRows\(\)\.filter\(r => !r\.classList\.contains\('is-signer'\)\); \}/);
    assert.match(fnOf(PD, 'pd2FormAsk'), /const rows = pd2FormAskRows\(\);/);
    assert.match(fnOf(PD, 'pd2FormAskTakes'), /pd2FormAskRows\(\)\.length/);
  });
  test('5 a sign link held for its turn says so, never "Updated on their link"', () => {
    const CO = R('js/core.js');
    const f = new Function('i18t', fnOf(CO, 'shareSentLabel') + ';return shareSentLabel;')(k => k);
    assert.equal(f({ ch: 'email', mailed: false, held: true, turn: true }), 'co_link_held');
    assert.equal(f({ ch: 'email', mailed: false, held: true }), 'co_sent_btn_held', 'CONTROL: a held standing link');
    assert.equal(f({ ch: 'email', mailed: true, turn: false }), 'co_sent_btn');
    assert.match(CO, /turn:!!\(r\.heldForTurn && !r\.emailSent\) \};/);
  });
  test('6 an open list lets the keyboard move and choose', () => {
    const arm = strip(fnOf(R('js/core.js'), '_selMenuArmDoc'));
    assert.doesNotMatch(arm, /ev\.key !== 'Escape' && ev\.key !== 'Tab'\)\{ ev\.preventDefault\(\); \}/, 'every key was swallowed');
    assert.match(arm, /Arrow\(\?:Up\|Down\|Left\|Right\)\|Home\|End\|PageUp\|PageDown[\s\S]{0,80}selectMenuClose\(\);/);
  });
  test('7 the middle page never comes back once the reader has pressed', () => {
    const H = R('js/views/homeboard.js');
    const w = H.slice(H.indexOf('const whenPaper'), H.indexOf('const midBack'));
    assert.match(w, /if \(gaveUp \|\| moved\)\{ off\(\); return; \}/);
    assert.match(w, /HB_RESUME_HAND\.forEach\(e => window\.addEventListener\(e, mine, \{ capture: true, passive: true \}\)\);/);
  });
  test('8 the shelf\'s latest is the last put away; a refused stream name saves nothing; the said currency only for the said amount', () => {
    assert.match(R('js/views/register.js'), /const shut=last\?null:ended\.slice\(\)\.sort\(\(a,b\)=>String\(b\.updatedAt\|\|b\.updated_at\|\|''\)/);
    const ps = fnOf(R('js/views/settings.js'), 'stPsSave');
    assert.ok(ps.indexOf('renameCustomFolder(') < ps.indexOf('stKpSave('), 'the name before Keeping');
    const WZ = R('js/wizard.js');
    const take = new Function(WZ.slice(WZ.indexOf("let _naBornAmt"), WZ.indexOf('function contractCurrencyTake(')).replace(/^let _naBornAmt=null;/m, '')
      .replace(/^/, 'let _naBornCur="", _naBornAmt=null;') + fnOf(WZ, 'contractCurrencyTake') + ';return { next: contractCurrencyNext, take: contractCurrencyTake };')();
    take.next('KES', 3500000);
    assert.equal(take.take('3500000'), 'KES'); assert.equal(take.take(''), '', 'a cleared value'); assert.equal(take.take(200000), '', 'a value typed again');
    take.next('KES'); assert.equal(take.take(99), 'KES', 'CONTROL: no amount said, the currency stands');
  });
  test('9 the test AI answers a read on arrival as a read is shaped', () => {
    assert.match(R('test/helpers.js'), /: toolName === 'break_down' \? \{ head: 'Read', sub: 'Nothing to flag in this stubbed read\.', regions: \[\], points: \[\] \}/);
  });
});
