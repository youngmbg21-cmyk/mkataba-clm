/* f1410 — REQUEST TO CONTRACT, STEP 2 ROUND G (brief of 2 Dec 2026: bug 11; Part C 5, 6, 7). AT THE PARENT every check
   below fails.
     11 the request's badge says where the check stands: "With Wanjiru to check", "Wanjiru asked for a change",
        "Wanjiru says it looks right" — never "Drafted" while the timeline says Sent
     C5 one tap from the email (owner, decision 3: 7 days): /r/<token> shows the request's status and the draft, read-only,
        with Looks right · Change this; the answer is a form press (never a GET), the link is spent once answered and
        runs out after seven days; a fresh send makes a fresh link
     C6 the email says when it is due ("Please answer within 3 days")
     C7 "People & roles" (and People) find the Settings people page
   WHO MUST NOT: a link nobody was sent opens nothing; a mail scanner's GET answers nothing; an answered or run-out link
   answers nothing; a draft the asker can no longer open is not shown on the page. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { startHatiWithMail, seedWorkspace, FIXTURES, FOLDER_A } = require('./helpers');

describe('f1410 C5 C6 the requester\'s link', () => {
  let h, W, rq, tok;
  before(async () => {
    h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id: 'MK-G1', name: 'Warehousing — Nordic Storage', status: 'Draft', folder: FOLDER_A, redlineText: '<p>1. Storage. The Operator stores the goods.</p>', format: 'rich', hash: null, signatures: [], signedAt: null });
    assert.equal((await W.admin.raw('/api/contracts/MK-G1', { method: 'PUT', body: { contract: k, baseVersion: 0 } })).status, 200);
    rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Warehousing for Q2', need: 'Storage with Nordic Storage AB', folder: FOLDER_A } })).request;
    assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'drafted', contractId: 'MK-G1' } })).status, 200);
    h.mail.reset();
    const r = await W.admin.raw('/api/intake/' + rq.id + '/check', { method: 'POST', body: { note: 'Please check the storage clause.' } });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    const m = h.mail.sent.find(x => /\/r\/[a-f0-9]{48}/.test(x.text));
    assert.ok(m, 'the email carries the link'); tok = /\/r\/([a-f0-9]{48})/.exec(m.text)[1];
    assert.match(m.text, /this link works for 7 days/); assert.match(m.text, /Please answer within 3 days\./);
  });
  after(async () => { await h.stop(); });
  const page = (t, o) => fetch(h.base + '/r/' + t, o).then(async r => ({ status: r.status, text: await r.text() }));
  test('the page: the request, its status, the draft as words, the two answers; nothing answered by opening it', async () => {
    const p = await page(tok);
    assert.equal(p.status, 200); assert.match(p.text, /Warehousing for Q2/); assert.match(p.text, /The Operator stores the goods\./);
    assert.match(p.text, /<button name="a" value="ok"/); assert.match(p.text, /<button name="a" value="change"/);
    const st = ((await W.restricted.json('/api/intake')).requests || []).find(x => x.id === rq.id);
    assert.equal(st.check.state, 'sent', 'a GET answers nothing');
  });
  test('who must not: a link nobody was sent', async () => {
    assert.equal((await page('a'.repeat(48))).status, 404);
    assert.equal((await page('not-a-token')).status, 404);
  });
  test('Change this needs words; Looks right answers, the sender is told, the link is spent', async () => {
    const post = body => page(tok, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    assert.equal((await post('a=change&note=')).status, 400);
    h.mail.reset();
    const ok = await post('a=ok&note=');
    assert.equal(ok.status, 200); assert.match(ok.text, /Thank you/);
    const st = ((await W.restricted.json('/api/intake')).requests || []).find(x => x.id === rq.id);
    assert.equal(st.check.state, 'ok');
    assert.ok(h.mail.sent.length >= 1, 'whoever sent it is told');
    assert.equal((await page(tok)).status, 404, 'spent once answered');
    assert.equal((await post('a=ok')).status, 404);
  });
});

describe('f1410 the pieces', () => {
  const IK = R('js/views/intake.js'), S = R('server/server.js');
  test('11 the badge reads the check', () => {
    assert.match(IK, /if \(r\.check\.state === 'sent'\) return \{ tone: 'amber', w: iknByMe\(r\) \? i18t\('ikn_st_check_you'\) : i18t\('ikn_st_check_with', \{ first: who \}\) \};/);
  });
  test('C5 the link runs out after seven days and only its hash is kept', () => {
    assert.match(S, /const IK_CHECK_LINK_DAYS = 7;/);
    assert.match(S, /check_token_hash=\?, check_token_exp=\? WHERE id=\?'\)\n\s*\.run\(crypto\.createHash\('sha256'\)/);
    assert.match(S, /Date\.parse\(r\.check_token_exp\) < Date\.now\(\)/);
  });
  test('C7 People & roles finds the people page', () => {
    const N = R('js/navmap.js');
    assert.match(N, /\['people', navPlaceRe\(\['people & roles', 'people and roles'/);
    assert.match(N, /k === 'people' \? \{ k: 'company', kind: 'page', key: 'team' \}/);
    assert.match(N, /\['team', 'st_pg_people_roles'\]/);
  });
});
