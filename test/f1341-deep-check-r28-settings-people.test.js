'use strict';
/* f1341 — DEEP CHECK ROUND 28 — Settings and people (found 30 Nov 2026; each check red on origin/main).
   Run: node --test --test-reporter=spec test/f1341-deep-check-r28-settings-people.test.js

   R28-1 What Jambo could not place (Settings › Jambo): "N this week" and the row's "N waiting" still counted the rows held
         back from an admin by a private stream (R24-1 held the rows back, not the counts). A count matches the list.
   R28-2 An account still on its TEMPORARY password (an admin made it, or reset it, and knows it) could act on shared
         records through routes that asked only `auth`: above all it could give "a second admin's yes" to a look change
         (and to a playbook change) — the admin who reset a colleague signs in as them and approves their own change.
         passwordCurrent ("anything done under it is not attributable") stood on every editor/admin route but not these.
   R28-3 Removing a member left their work pointing at nobody: an approval rule naming them (nobody else may answer it,
         so every contract it covers can never be signed), a colleague's away rule naming them as stand-in, the
         requests they held, who they approved or reviewed for. Making someone a Viewer hands all of that on
         (srvViewerHandOn, R1-3); removing them, the stronger act, did none of it, and the admin was told nothing.
   R28-4 The company trail never kept an admin's people acts: the made-a-Viewer line srvViewerHandOn writes was dropped
         (its kind was not in ACCT_KINDS), and a role change, a password reset and a removal wrote no line at all. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, FOLDER_B } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const day = off => new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);

test('R28-1 the lessons page counts only the rows it may show', async () => {
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    const uid = String(W.users.unrestricted.id);
    const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid] } });
    assert.equal(p.status, 200, p.text);
    await W.unrestricted.json('/api/jambo/unplaced', { method: 'POST', body: { text: 'who guarantees the coast listing', page: 'dashboard', ref: 'MK-B2', next: 'register' } });
    await W.unrestricted.json('/api/jambo/unplaced', { method: 'POST', body: { text: 'where are my lessons', page: 'dashboard', ref: '', next: 'register' } });
    const r = await W.admin.json('/api/jambo/unplaced');
    /* RE-POINTED (10 Dec 2026, owner: "hide them"): the row typed with no contract open is now withheld from an admin
       with a wall (was: "control: one row is shown") */
    assert.equal(r.hidden, 1, 'control: one row is held back');
    assert.equal(r.withheld, 1, 'the row typed with no contract open is withheld, and counted');
    assert.equal(r.rows.length, 0, 'nothing else is shown');
    assert.equal(r.week, r.rows.length, '"this week" counts a row the admin is not shown');
    assert.equal(r.total, r.rows.length + (r.more || 0) + (r.hidden || 0) + (r.withheld || 0), 'what is held back stays counted on its own');
    /* the Settings row's "N waiting" reads the shown count, never the hidden rows */
    const S = strip(R('js/views/settings.js'));
    const st = S.slice(S.indexOf('lessons:{'), S.indexOf('lessons:{') + 600);
    assert.match(st, /hidden/, 'the Settings row\'s count "N waiting" is the whole table, held-back rows included');
  } finally { await h.stop(); }
});

test('R28-2 an account on its temporary password cannot give the second admin\'s yes', async () => {
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    /* a second admin; the first resets their password and so knows it */
    const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Bea Admin', email: 'bea@example.co.ke', role: 'admin', password: 'their-first-pass-1' } });
    const bea = h.client('bea');
    await bea.json('/api/login', { method: 'POST', body: { email: 'bea@example.co.ke', password: 'their-first-pass-1' } });
    await bea.json('/api/password/change', { method: 'POST', body: { current: 'their-first-pass-1', password: 'beas-own-pass-9' } });
    const reset = await W.admin.json('/api/users/' + made.user.id + '/reset-password', { method: 'POST', body: { password: 'known-to-amina-1' } });
    assert.ok(reset.temp, 'control: the reset gave the admin the password');
    const asBea = h.client('as-bea');
    const li = await asBea.raw('/api/login', { method: 'POST', body: { email: 'bea@example.co.ke', password: 'known-to-amina-1' } });
    assert.equal(li.status, 200, 'control: the temporary password signs in');
    /* Amina proposes a look change; "Bea" (Amina on Bea's temporary password) says yes */
    const pr = await W.admin.json('/api/look/changes', { method: 'POST', body: { defaultFooterText: 'Confidential — R28' } });
    assert.ok(pr.change && pr.change.id, 'control: a change waits: ' + JSON.stringify(pr).slice(0, 200));
    const yes = await asBea.raw('/api/look/changes/' + pr.change.id + '/decide', { method: 'POST', body: { yes: true } });
    assert.equal(yes.status, 403, 'the second admin\'s yes was given under a temporary password another admin knows: ' + yes.status);
    /* the same wall on every other auth-only route that acts on shared records */
    const SRV = R('server/server.js');
    const ACTS = [
      "app.post('/api/look/changes',", "app.post('/api/look/changes/:id/decide',", "app.post('/api/look/changes/:id/withdraw',",
      "app.post('/api/look/changes/:id/revert',", "app.post('/api/standards/changes',", "app.post('/api/standards/changes/:id/decide',",
      "app.post('/api/standards/changes/:id/withdraw',", "app.post('/api/settings-asks',", "app.patch('/api/settings-asks/:id',",
      "app.put('/api/jambo/lessons',", "app.delete('/api/jambo/unplaced/:id',", "app.put('/api/me/away',", "app.delete('/api/me/away',",
      "app.post('/api/intake',", "app.patch('/api/intake/:id',", "app.post('/api/notebook',", "app.put('/api/notebook/:id',",
      "app.post('/api/notebook/:id/checked',", "app.post('/api/notebook/:id/unchecked',", "app.delete('/api/notebook/:id',",
      "app.post('/api/notebook/:id/restore',", "app.post('/api/notebook/:id/shelf',", "app.delete('/api/findings/:id',"];
    const lines = SRV.split('\n');
    for (const a of ACTS) {
      const line = lines.find(l => l.startsWith(a));
      assert.ok(line, 'route found: ' + a);
      assert.match(line.slice(0, 160), /passwordCurrent|, editor|, admin\b/, 'acts without asking for the person\'s own password: ' + a);
    }
    /* THE ONLY WRITES OPEN BEFORE ONE'S OWN PASSWORD: the account's own security and sign-out, one's own private
       things, reading aids and Jambo readings. A new route that acts on a shared record asks passwordCurrent (or
       editor/admin, which ask it); one that truly belongs here is added to this list on purpose. Jambo's paid readings
       left the list, and a role gate of its own (templateManager) is no exemption (Deep Check round 28, fresh eyes). */
    const OPEN = ['/api/me/totp/start', '/api/me/totp/verify', '/api/me/totp/disable', '/api/me/totp/recovery', '/api/sessions/:id',
      '/api/logout', '/api/contracts/:id/here', '/api/me/lang', '/api/board/feedback', '/api/private-streams/:fid/seen',
      '/api/ai/brief', '/api/columns/answers', '/api/me/email',
      '/api/sign-meta', '/api/jambo/unplaced', '/api/findings/sends/:id', '/api/users/:id', '/api/live/beat', '/api/me/prefs',
      '/api/home/gifts/:id/seen', '/api/home/gifts/:id/dismiss', '/api/home/gifts/:id', '/api/home/kept', '/api/home/moved',
      '/api/password/change', '/api/push/subscribe', '/api/push/unsubscribe', '/api/me/items', '/api/me/items/:id', '/api/me/watches',
      '/api/me/watches/:id'];
    const loose = lines.filter(l => /^app\.(put|post|patch|delete)\(/.test(l) && /, auth\b/.test(l) && !/passwordCurrent|, editor|, admin\b/.test(l))
      .map(l => (l.match(/^app\.\w+\('([^']+)'/) || [])[1]).filter(p => !OPEN.includes(p));
    assert.deepEqual(loose, [], 'a write route acts before the person has their own password');
  } finally { await h.stop(); }
});

test('R28-3 removing a member hands their work on, as making them a Viewer does', async () => {
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    const mia = W.users.unrestricted;
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [{ id: 'r1', order: 1, name: 'Finance check',
      cond: { type: 'value', op: '>=', value: 1 }, approver: { kind: 'member', id: mia.id, name: mia.name } }] } });
    const set = await W.restricted.raw('/api/me/away', { method: 'PUT', body: { from: day(0), to: day(5), deputyId: mia.id } });
    assert.equal(set.status, 200, 'control: an away rule names her as stand-in');
    const del = await W.admin.json('/api/users/' + mia.id, { method: 'DELETE' });
    assert.ok(del.ok, 'control: removed');
    const boot = await W.admin.json('/api/bootstrap');
    const rule = (((boot.settings || {}).appSettings || boot.settings || {}).approvalRules || []).find(x => x.id === 'r1');
    assert.ok(rule && rule.approver && rule.approver.role === 'admin', 'an approval rule still names a removed member — nobody may answer it: ' + JSON.stringify(rule && rule.approver));
    const away = await W.restricted.json('/api/me/away');
    assert.ok(!(away.mine && String(away.mine.deputyId) === String(mia.id)), 'a removed member still "answers" for an absent colleague');
    assert.match(String(del.handedOn || ''), /approval rule/, 'the admin was not told what the removal handed on: ' + JSON.stringify(del));
  } finally { await h.stop(); }
});

test('R28-4 the company trail keeps an admin\'s people acts', async () => {
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    const nv = W.users.novalues, un = W.users.unrestricted, re = W.users.restricted;
    await W.admin.json('/api/users/' + nv.id, { method: 'PATCH', body: { role: 'viewer' } });
    const rs = await W.admin.json('/api/users/' + re.id + '/reset-password', { method: 'POST', body: {} });
    assert.ok(rs.temp, 'control: a temporary password was made');
    await W.admin.json('/api/users/' + un.id, { method: 'DELETE' });
    const t = await W.admin.raw('/api/trail/export?from=' + day(-1) + '&to=' + day(1) + '&fmt=csv');
    assert.equal(t.status, 200, t.text.slice(0, 200));
    assert.match(t.text, /Role changed[^\n]*No Values Legal/, 'a role change is not on the trail');
    assert.match(t.text, /No Values Legal[^\n]*now a Viewer|Made a Viewer/, 'the made-a-Viewer hand-on line is dropped');
    assert.match(t.text, /Password reset[^\n]*Restricted Legal/, 'an admin\'s password reset is not on the trail');
    assert.match(t.text, /Member removed[^\n]*Unrestricted Legal/, 'a removal is not on the trail');
    assert.ok(!t.text.includes(rs.temp), 'the trail never carries a password');
  } finally { await h.stop(); }
});
