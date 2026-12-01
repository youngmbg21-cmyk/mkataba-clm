/* f1358 — HAND OVER THEIR WORK (owner, 1 Dec 2026: "Build the Legora + Stripe way" — the drawing "Two gaps, drawn",
   gap 2). Everything a person holds, read on the server; one writer, admins only; each item to the colleague chosen.
   WHO MUST NOT: a non-admin (403, both routes); a Viewer, the person themself or nobody as the one who takes over;
   a contract to someone who cannot see its stream; an item the body names that the person does not hold. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('f1358 hand over their work, on the server', () => {
  let h, W;
  const put = async (id, edit) => {
    const c = await W.admin.json('/api/contracts/' + id); const v = c._v; delete c._v;
    edit(c); await W.admin.json('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: v } });
  };
  before(async () => {
    h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
    const U = W.users.unrestricted;
    await put('MK-A2', c => { c.owner = { id: U.id, name: U.name }; c.obligations = [{ id: 'ob1', desc: 'Send the quarterly report', due: '2027-01-15', party: 'us', assignee: U.name }]; });
    await put('MK-B2', c => { c.owner = { id: U.id, name: U.name }; });
  });
  after(async () => { if (h) await h.stop(); });

  test('(1) the holdings: contracts owned and duties watched; never for a non-admin', async () => {
    const id = W.users.unrestricted.id;
    const H = await W.admin.json('/api/users/' + id + '/holdings');
    const refs = H.items.map(x => x.kind + ':' + x.ref);
    assert.ok(refs.includes('contract:MK-A2') && refs.includes('contract:MK-B2'), refs.join(' '));
    assert.ok(refs.includes('duty:MK-A2:ob1'), 'the duty they watch');
    assert.ok(!refs.includes('contract:MK-A1'), 'only what they hold');
    const r = await W.unrestricted.raw('/api/users/' + id + '/holdings');
    assert.equal(r.status, 403, 'a non-admin is refused');
    const p = await W.unrestricted.raw('/api/users/' + id + '/handover', { method: 'POST', body: { to: W.users.restricted.id } });
    assert.equal(p.status, 403, 'and cannot hand over');
  });

  test('(2) a Viewer, the person themself or nobody cannot take over', async () => {
    const id = W.users.unrestricted.id;
    await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { role: 'viewer' } });
    for (const to of [W.users.novalues.id, id, '']){
      const r = await W.admin.raw('/api/users/' + id + '/handover', { method: 'POST', body: { to } });
      assert.equal(r.status, 400, 'refused: ' + to);
    }
    const back = await W.admin.json('/api/contracts/MK-A2');
    assert.equal(String(back.owner.id), String(id), 'nothing moved');
  });

  test('(3) each item to its colleague, through the stream wall; a forged item is ignored', async () => {
    const id = W.users.unrestricted.id, to = W.users.restricted.id;   // restricted sees folder A (proc) only
    const r = await W.admin.json('/api/users/' + id + '/handover', { method: 'POST', body: { to,
      items: [{ kind: 'contract', ref: 'MK-B1', to }] } });
    const moved = r.moved.map(x => x.kind + ':' + x.ref);
    assert.ok(moved.includes('contract:MK-A2') && moved.includes('duty:MK-A2:ob1'), moved.join(' '));
    assert.ok(!moved.includes('contract:MK-B1'), 'a contract they never held is not handed over');
    assert.ok(r.refused.some(x => x.ref === 'MK-B2' && /cannot see/.test(x.why)), 'MK-B2 is in a stream the taker cannot see');
    const a2 = await W.admin.json('/api/contracts/MK-A2');
    assert.equal(String(a2.owner.id), String(to));
    assert.equal(a2.obligations.find(o => o.id === 'ob1').assignee, 'Restricted Legal');
    assert.ok((a2.audit || []).some(e => e.action === 'Owner' && /Handed over/.test(e.detail)), 'the contract\'s trail says so');
    const b1 = await W.admin.json('/api/contracts/MK-B1');
    assert.notEqual(String((b1.owner || {}).id || ''), String(to));
    const b2 = await W.admin.json('/api/contracts/MK-B2');
    assert.equal(String(b2.owner.id), String(id), 'MK-B2 stays until someone who can see it takes it');
  });
});

describe('f1358 the screen, as drawn', () => {
  const S = strip(R('js/views/settings.js'));
  test('the person\'s sheet: Hand over their work beside Reset password and Remove', () => {
    assert.match(S, /id="tm-handover">\$\{icon\('users','w-3\.5 h-3\.5'\)\} \$\{esc\(i18t\('wh_btn'\)\)\}<\/button>`:''\}<button type="button" id="tm-remove"/);
    assert.match(S, /getElementById\('tm-handover'\)\?\.addEventListener\('click',\(\)=>stHoldLeaveThen\(\(\)=>settingsHandoverOpen\(u\)\)\)/);
  });
  test('tabs with counts, Everything to, a table with status and Goes to, Hand over N', () => {
    for (const k of ['wh-tabs', 'data-wh-tab', 'id="wh-all"', 'wh-table', 'wh-badge', 'data-wh-to', "i18tn('wh_go'"]) assert.ok(S.includes(k), k);
    assert.match(S, /it\.kind === 'request' \? \[\['queue', i18t\('wh_to_queue'\)\]\]/);
    assert.match(S, /const whTakers = u => \(getUsers\(\) \|\| \[\]\)\.filter\(x => x && x\.id !== u\.id && x\.role !== 'viewer'\);/);
  });
  test('Remove asks for the handover first while they hold work', () => {
    /* re-pointed (f1390, 1 Dec 2026): Remove's step became the one step every door asks (whFirstAsk) — made a Viewer too */
    assert.match(S, /async function whFirstAsk[\s\S]*?api\('users\/'\+encodeURIComponent\(t\.id\)\+'\/holdings'\)[\s\S]*?wh_first_go/);
    assert.match(S, /async function settingsRemoveMember[\s\S]*?whFirstAsk\(t,'remove'\)[\s\S]*?st_remove_member_q/);
  });
  test('every word in both books', () => {
    const src = R('js/i18n.js');
    for (const k of ['wh_btn', 'wh_title', 'wh_all_to', 'wh_goes_to', 'wh_go_one', 'wh_go_other', 'wh_first_q', 'wh_first_go', 'wh_first_skip', 'wh_told', 'wh_hidden_one', 'wh_hidden_other', 'mail_wh_to_subject', 'mail_wh_to_line', 'mail_wh_from_subject', 'mail_wh_from_line'])
      assert.equal((src.match(new RegExp('\\n\\s+' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
  });
});
