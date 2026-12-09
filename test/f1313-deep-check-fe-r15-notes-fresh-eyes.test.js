'use strict';
/* f1313 — DEEP CHECK ROUND 15, FRESH EYES (separate reviewer, 30 Nov 2026): notes and live conversations.
   (1) A TAG TO THE OTHER SIDE MAILS ONLY A NOTE THAT CROSSED (FE15-1): POST /api/contracts/:id/mention mailed whatever
       words the body carried to the person on the other side — an internal note's words, or words on no note at all —
       and to a person of ANOTHER outside party than the note's room. The words mailed to them are now the channel copy
       of the shared note named by `noteId`, in that person's own party's room; anything else is skipped and said.
   (2) THE MAIL TO THE OTHER SIDE LEAVES A HISTORY LINE (FE15-2): every act leaves a record the server writes — the
       chase route says its mail in History; a tag mailed to the other side said nothing.
   (3) A VIEWER IS NOT MAILED A TAG (FE15-3): the page's internal picker offers no Viewer (reviewCandidates); the
       route mailed one named by id all the same.
   (4) THE LIVE STREAM ASKS WHO THEY ARE NOW (FE15-4): a signed-in stream kept the person as they were when it opened,
       so an admin made a member walled off a contract still heard its pings.
   (5) A WITHDRAWN LINK'S STREAM HEARS NOTHING MORE (FE15-5): a link's open stream kept hearing its room after the link
       was withdrawn.
   (6) A VIEWER TYPES IN NO ROOM (FE15-6): POST /api/live/beat carried "is typing" in a Viewer's name to colleagues.
   Each red at the parent (origin/main 2d0f2e5fe). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

const CID = 'MK-FE15';
function listen(base, pathname, cookie){
  const ctl = new AbortController(), events = [];
  let raw = '';
  fetch(base + pathname, { headers: cookie ? { Cookie: cookie } : {}, signal: ctl.signal }).then(async res => {
    if (res.status !== 200) { events.push({ event: 'status', data: res.status }); return; }
    const dec = new TextDecoder();
    try {
      for await (const chunk of res.body) {
        raw += dec.decode(chunk, { stream: true });
        let i;
        while ((i = raw.indexOf('\n\n')) >= 0) {
          const block = raw.slice(0, i); raw = raw.slice(i + 2);
          const ev = (block.match(/^event: (.*)$/m) || [])[1], data = (block.match(/^data: (.*)$/m) || [])[1];
          if (ev) events.push({ event: ev, data: data ? JSON.parse(data) : null });
        }
      }
    } catch (_) { /* closed */ }
  }).catch(() => {});
  return { events, stop(){ ctl.abort(); } };
}
const until = async (fn, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise(r => setTimeout(r, 25)); } return !!fn(); };
const pause = ms => new Promise(r => setTimeout(r, ms));

describe('f1313 — Deep Check round 15, fresh eyes', () => {
  let h, W, A, viewer, admin2, token;
  const streams = [];
  const open = (p, cookie) => { const x = listen(h.base, p, cookie); streams.push(x); return x; };
  const notesFor = x => x.events.filter(e => e.event === 'notes' && e.data && e.data.c === CID);
  before(async () => {
    h = await H.startHatiWithMail({ HATI_AGENTS_AUTO: 'off' });
    const c = H.fixtureContract(CID, 'Warehousing Services Agreement', 'Brava Africa Ltd', 'sales', 1000, 'Under Review');
    Object.assign(c, { counterpartyName: 'Guliz Cetin', counterpartyEmail: 'guliz@bravaafrica.example',
      parties: [{ id: 'py_us', name: 'Highland Corporate Ltd', side: 'ours' },
        { id: 'pa', name: 'Brava Africa Ltd', side: 'theirs', email: 'guliz@bravaafrica.example' },
        { id: 'pb', name: 'Kilimo Logistics', side: 'theirs' }],
      signerPlan: [{ id: 'sg-b', party: 'counterparty', partyId: 'pb', name: 'Otieno Kilimo', email: 'otieno@kilimo.example' }],
      thread: [{ id: 'fe-in', side: 'owner', visibility: 'internal', who: 'Amina Otieno', at: new Date().toISOString(), text: 'Our walk-away is ninety days.' }] });
    W = await H.seedWorkspace(h, { approvalRules: [], contracts: [c] });
    A = W.admin;
    const mk = async (name, email, role) => {
      const r = await A.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } });
      const cl = h.client(email);
      await cl.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
      await cl.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
      return { client: cl, user: r.user };
    };
    viewer = await mk('Vera Viewer', 'vera@example.co.ke', 'viewer');
    admin2 = await mk('Second Admin', 'second@example.co.ke', 'admin');
    /* a shared note in Brut's room, on the channel */
    const p = await A.raw('/api/contracts/' + CID + '/messages', { method: 'POST', body: { topic: 'contract', partyId: 'pa', body: 'Could you look at Article 1?', meta: { id: 'fe-out' } } });
    assert.equal(p.status, 200, JSON.stringify(p.json));
    const s = await A.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', org: 'Highland Corporate Ltd', contract: { id: CID, name: 'Warehousing Services Agreement' } }, channel: 'link', purpose: 'negotiate',
      recipient: { name: 'Guliz Cetin', email: 'guliz@bravaafrica.example' } } });
    token = s.token;
    assert.ok(token, JSON.stringify(s));
  });
  after(async () => { streams.forEach(x => x.stop()); if (h) await h.stop(); });

  test('(1a) words on no shared note are never mailed to the other side', async () => {
    h.mail.sent.length = 0;
    const r = await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: {
      people: [{ name: 'Guliz Cetin' }], note: 'Our walk-away is ninety days.' } });
    assert.equal(h.mail.sent.filter(m => /guliz@/.test(String(m.to))).length, 0, 'no mail to them: ' + JSON.stringify(r).slice(0, 300));
    assert.ok((r.skipped || []).some(x => x.why === 'not-shared'), 'said: ' + JSON.stringify(r).slice(0, 300));
  });

  test('(1b) an internal note named by its id is never mailed to the other side', async () => {
    h.mail.sent.length = 0;
    await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: {
      people: [{ name: 'Guliz Cetin' }], noteId: 'fe-in', note: 'Our walk-away is ninety days.' } });
    assert.ok(!h.mail.sent.some(m => /ninety/.test(JSON.stringify(m))), 'the internal words never left');
  });

  test('(1c) a shared note is mailed with the words that crossed, never the body\'s', async () => {
    h.mail.sent.length = 0;
    const r = await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: {
      people: [{ name: 'Guliz Cetin' }], noteId: 'fe-out', note: 'Our walk-away is ninety days.' } });
    const m = h.mail.sent.find(x => /guliz@/.test(String(x.to)));
    assert.ok(m, 'the tag went: ' + JSON.stringify(r).slice(0, 300));
    const said = JSON.stringify(m);
    assert.match(said, /Could you look at Article 1\?/);
    assert.ok(!/ninety/.test(said), 'the body\'s words are not the note');
  });

  test('(1d) a note in one party\'s room is never mailed to another party\'s person', async () => {
    h.mail.sent.length = 0;
    const r = await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: {
      people: [{ id: 'sg-b', name: 'Otieno Kilimo' }], noteId: 'fe-out', note: 'Could you look at Article 1?' } });
    assert.equal(h.mail.sent.filter(m => /otieno@kilimo/.test(String(m.to))).length, 0, JSON.stringify(r).slice(0, 300));
  });

  test('(2) a tag mailed to the other side leaves a History line', async () => {
    const t2 = await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: { people: [{ name: 'Guliz Cetin' }], noteId: 'fe-out' } });
    const c = (await A.json('/api/contracts/' + CID)) || {};
    const lines = (c.audit || []).filter(a => a && /Guliz Cetin/.test(String(a.detail || '')) && /note/i.test(String(a.detail || '')));
    assert.ok(lines.length >= 1, 'History says it: ' + JSON.stringify(t2).slice(0, 200) + JSON.stringify((c.audit || []).slice(-3)));
  });

  test('(3) a Viewer named in a note is not mailed', async () => {
    h.mail.sent.length = 0;
    const r = await A.json('/api/contracts/' + CID + '/mention', { method: 'POST', body: {
      people: [{ id: String(viewer.user.id), name: 'Vera Viewer' }], noteId: 'fe-in', note: 'Have a look' } });
    assert.equal(h.mail.sent.filter(m => /vera@/.test(String(m.to))).length, 0, JSON.stringify(r).slice(0, 300));
    assert.ok((r.skipped || []).some(x => x.why === 'viewer'), 'said: ' + JSON.stringify(r).slice(0, 300));
  });

  test('(4) an admin made a walled-off member stops hearing the contract on an open stream', async () => {
    const x = open('/api/live', admin2.client.cookie);
    assert.ok(await until(() => x.events.some(e => e.event === 'hello')));
    const pr = await A.raw('/api/users/' + admin2.user.id, { method: 'PATCH', body: { role: 'legal' } });
    assert.equal(pr.status, 200, JSON.stringify(pr.json));
    await A.json('/api/settings', { method: 'PUT', body: { folderAccess: { [W.users.restricted.id]: [H.FOLDER_A], [admin2.user.id]: [] } } });
    assert.equal((await admin2.client.raw('/api/contracts/' + CID)).status, 404, 'walled off now');
    await A.raw('/api/contracts/' + CID + '/notes/react', { method: 'POST', body: { key: 'fe-in', emoji: '\u{1F44D}' } });
    await pause(400);
    assert.equal(notesFor(x).length, 0, 'no ping for a contract they can no longer open');
  });

  test('(5) a withdrawn link\'s open stream hears nothing more', async () => {
    const x = open('/api/shares/' + token + '/live');
    assert.ok(await until(() => x.events.some(e => e.event === 'hello')), JSON.stringify(x.events));
    const rv = await A.raw('/api/shares/' + token + '/revoke', { method: 'POST', body: {} });
    assert.ok(rv.status === 200 || rv.status === 204, 'revoked: ' + rv.status + JSON.stringify(rv.json));
    await A.raw('/api/contracts/' + CID + '/messages', { method: 'POST', body: { topic: 'contract', partyId: 'pa', body: 'One more thing.', meta: { id: 'fe-out2' } } });
    await pause(400);
    assert.equal(notesFor(x).length, 0, 'nothing reaches a withdrawn link');
  });

  test('(6) a Viewer\'s typing beat is refused and reaches nobody', async () => {
    const x = open('/api/live', A.cookie);
    assert.ok(await until(() => x.events.some(e => e.event === 'hello')));
    const r = await viewer.client.raw('/api/live/beat', { method: 'POST', body: { c: CID, room: 'internal', k: 'fe-in', typing: true } });
    await pause(300);
    assert.equal(x.events.filter(e => e.event === 'beat').length, 0, 'no "is typing" in a Viewer\'s name: ' + r.status);
    assert.equal(r.status, 403);
  });
});
