/* RULE 2 (PERMISSIONS) — THE FIXES, 8 Dec 2026 (owner: "Fix the Rule 2 (permissions) findings in HaTi").
   Every finding of the Rule 2 deep check (audit-tests/rule2-permissions-walk.test.js, the checklist's Fix plan) proved
   by RUNNING it, each as every role it touches: signed out, a Viewer, an Editor without the grant, an Editor with it,
   and an Admin. Written before the fixes and run red against the unfixed server first; green only after.
     P1  the company's legal identity (name, registration number, address) is an admin's, on the template-profile route
         too, and a profile value never beats the branding identity when a contract is filled in.
     P2  the template list (PUT /api/settings/templates) and DELETE /api/templates/:id: adding, rewriting or deleting a
         template needs the "new paper" grant (owner, 8 Dec 2026: "Delete needs permission"); renaming and re-filing do not.
     P3  filing categories: an Editor adds, never renames or removes; a link's answer is marked applied only by someone
         who may see its contract, nothing written before that is asked; asking a question with the same words never
         renames a column the asker may not rename.
     P4  the AI key's last four characters only to admins; request-tracking and advice-tracker links kept only as their
         SHA-256 (with the secret sealed for the team's Copy link), moved on start without breaking a link already sent,
         and run out 90 days after the request is finished. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const dbOf = dir => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
const sql = (dir, q, ...a) => { const d = dbOf(dir); try { return /^\s*select/i.test(q) ? d.prepare(q).all(...a) : d.prepare(q).run(...a); } finally { d.close(); } };
const key = t => 'sha256:' + crypto.createHash('sha256').update(String(t)).digest('hex');
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString();

/* the five people every fix is asked of */
async function people(h, W) {
  const out = h.client('nobody');
  let made = null;
  const mk = async (name, email, role) => {
    made = (await W.admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } })).user;
    const c = h.client(email);
    await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
    await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    return c;
  };
  const viewer = await mk('Vic Viewer', 'vic@example.co.ke', 'viewer');
  const granted = await mk('Pat Paper', 'pat@example.co.ke', 'legal');
  const pat = made;
  assert.equal((await W.admin.raw('/api/users/' + pat.id, { method: 'PATCH', body: { newPaper: true } })).status, 200);
  /* W.unrestricted is an Editor (Legal) WITHOUT the new-paper grant: it is off by default */
  return { out, viewer, editor: W.unrestricted, granted, admin: W.admin };
}

/* ================================================================ P1 */
describe('P1 — the company\'s name, registration number and address are an admin\'s, on PUT /api/org/profile-values too', () => {
  let h, W, P;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W);
    await W.admin.json('/api/org/branding', { method: 'PUT', body: { companyName: 'Highland Corporate Ltd', registrationNumber: 'C.123456', address: 'Riverside Drive, Nairobi' } });
  });
  after(async () => { await h.stop(); });
  const EVIL = { company_name: 'Evil Ltd', registration_number: 'X-666', address: '1 Nowhere Road' };
  const stored = async () => (await W.admin.json('/api/org/profile-values')).values;

  test('signed out 401, Viewer 403, Editor without the grant 403, Editor WITH the new-paper grant 403 — nothing stored', async () => {
    assert.equal((await P.out.raw('/api/org/profile-values', { method: 'PUT', body: { values: EVIL } })).status, 401);
    assert.equal((await P.viewer.raw('/api/org/profile-values', { method: 'PUT', body: { values: EVIL } })).status, 403);
    /* the admin keeps the address in the template profile too, so emptying it is a real change */
    assert.equal((await W.admin.raw('/api/org/profile-values', { method: 'PUT', body: { values: { address: 'Riverside Drive, Nairobi' } } })).status, 200);
    for (const [who, c] of [['an Editor without the grant', P.editor], ['an Editor with the new-paper grant', P.granted]]) {
      for (const [k, v] of Object.entries(EVIL)) {
        const r = await c.raw('/api/org/profile-values', { method: 'PUT', body: { values: { [k]: v } } });
        assert.equal(r.status, 403, who + ' changed ' + k + ': ' + r.status);
      }
      /* spelled another way, the same key: the route keys every value through one slug */
      assert.equal((await c.raw('/api/org/profile-values', { method: 'PUT', body: { values: { 'Company Name': 'Evil Ltd' } } })).status, 403, who + ' changed it spelled "Company Name"');
      /* emptying it is a change too */
      assert.equal((await c.raw('/api/org/profile-values', { method: 'PUT', body: { values: { address: '' } } })).status, 403, who + ' emptied the address');
    }
    const s = await stored();
    for (const k of Object.keys(EVIL)) assert.notEqual(s[k], EVIL[k], k + ' was stored after a refusal');
  });

  test('an Editor still saves the company\'s other template answers, and sending the identity unchanged is not a change', async () => {
    assert.equal((await P.editor.raw('/api/org/profile-values', { method: 'PUT', body: { values: { town: 'Nairobi' } } })).status, 200);
    assert.equal((await stored()).town, 'Nairobi');
    await W.admin.json('/api/org/profile-values', { method: 'PUT', body: { values: { company_name: 'Highland Corporate Ltd' } } });
    assert.equal((await P.editor.raw('/api/org/profile-values', { method: 'PUT', body: { values: { company_name: 'Highland Corporate Ltd', town: 'Nakuru' } } })).status, 200,
      'a whole-form save that carries the identity as it stands is refused');
  });

  test('an Admin changes them (where Company & market leaves them blank — where it holds them, see the 409 below)', async () => {
    const b = { companyName: 'Highland Corporate Ltd', registrationNumber: 'C.123456', address: 'Riverside Drive, Nairobi' };
    assert.equal((await W.admin.raw('/api/org/branding', { method: 'PUT', body: { ...b, registrationNumber: '' } })).status, 200);
    assert.equal((await P.admin.raw('/api/org/profile-values', { method: 'PUT', body: { values: { registration_number: 'C.999999' } } })).status, 200);
    assert.equal((await stored()).registration_number, 'C.999999');
    assert.equal((await W.admin.raw('/api/org/branding', { method: 'PUT', body: { ...b } })).status, 200, 'put back for the tests after');
  });

  test('a contract is filled with the BRANDING identity, never a profile value written over it (one left by the old gap)', async () => {
    /* what the gap left behind: a profile value an Editor wrote before this fix */
    sql(h.dataDir, "INSERT INTO org_profile_values (org_id, field_key, value) VALUES ('ws_default','company_name','Evil Ltd') ON CONFLICT(org_id, field_key) DO UPDATE SET value=excluded.value");
    const t = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Account Opening Form', category: 'sales' } });
    const d = await W.admin.json('/api/templates/' + t.template.id);
    const vid = d.versions[0].id;
    await W.admin.json(`/api/templates/${t.template.id}/versions/${vid}`, { method: 'PUT', body: {
      blocks: [{ orderIndex: 0, blockType: 'field_group', content: 'Supplier: {{org_name}}' }],
      fields: [{ fieldKey: 'org_name', label: 'Our company', fieldType: 'short_text', required: true, defaultValue: '{{org.company_name}}' }] } });
    const v = await W.admin.json(`/api/templates/${t.template.id}/versions/${vid}`);
    assert.equal(v.values.org_name, 'Highland Corporate Ltd', 'the profile value beat the admin-only branding name');
  });

  /* FOLLOW-UP (8 Dec 2026, the fresh reviewer's finding): an admin's name sent here while Company & market holds another
     was stored and never used — "ok" for a save that changed nothing a contract reads. Now said. */
  test('a name, number or address that Company & market already holds is refused here (409), for an Admin too — never a silent save', async () => {
    const r = await P.admin.raw('/api/org/profile-values', { method: 'PUT', body: { values: { company_name: 'Another Name Ltd' } } });
    assert.equal(r.status, 409, 'an Admin\'s identity value on the wrong page was accepted and then ignored');
    assert.deepEqual(r.json.brandingHolds, ['company_name']);
    assert.match(r.json.error, /Company & market/);
    assert.notEqual((await stored()).company_name, 'Another Name Ltd', 'and it was stored');
    assert.equal((await P.admin.raw('/api/org/profile-values', { method: 'PUT', body: { values: { company_name: 'Highland Corporate Ltd' } } })).status, 200,
      'the name Company & market holds, sent unchanged, still goes through');
  });
});

/* ================================================================ P2 */
describe('P2 — adding, rewriting or deleting a template needs the "new paper" grant, on both doors', () => {
  let h, W, P;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W); });
  after(async () => { await h.stop(); });
  const listOf = async () => ((await W.admin.json('/api/bootstrap')).settings || {}).customTemplates || [];
  const put = (c, list) => c.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: list } });
  const T0 = { id: 'tpl_base', name: 'Supply agreement', folder: 'proc', text: 'The supplier delivers.', body: 'The supplier delivers.', fields: [] };

  test('ADD: signed out 401, Viewer 403, Editor without the grant 403 (not stored); Editor with it and Admin 200', async () => {
    assert.equal((await put(W.admin, [T0])).status, 200);
    const add = id => [...[T0], { id, name: 'Evil NDA', folder: 'proc', text: 'All IP to Bob', body: 'All IP to Bob', fields: [] }];
    assert.equal((await put(P.out, add('tpl_x'))).status, 401);
    assert.equal((await put(P.viewer, add('tpl_x'))).status, 403);
    assert.equal((await put(P.editor, add('tpl_evil'))).status, 403, 'an Editor without the grant added a template');
    assert.ok(!(await listOf()).some(t => t.id === 'tpl_evil'), 'and it was stored');
    assert.equal((await put(P.granted, add('tpl_pat'))).status, 200);
    assert.ok((await listOf()).some(t => t.id === 'tpl_pat'));
    const now = await listOf();
    assert.equal((await put(P.admin, [...now, { id: 'tpl_adm', name: 'Admin paper', folder: 'proc', text: 'x', body: 'x', fields: [] }])).status, 200);
  });

  test('REWRITE: changing a template\'s words or blanks — Editor without the grant 403; with it 200', async () => {
    const list = await listOf();
    const rewrite = (field, value) => list.map(t => t.id === 'tpl_base' ? { ...t, [field]: value } : t);
    for (const [f, v] of [['body', 'All IP to Bob'], ['text', 'All IP to Bob'], ['fields', [{ key: 'x', label: 'X' }]], ['versions', [{ n: 1, body: 'old' }]]]) {
      assert.equal((await put(P.editor, rewrite(f, v))).status, 403, 'an Editor without the grant changed ' + f);
    }
    assert.equal((await listOf()).find(t => t.id === 'tpl_base').body, 'The supplier delivers.');
    assert.equal((await put(P.granted, rewrite('body', 'The supplier delivers on time.'))).status, 200);
    assert.equal((await listOf()).find(t => t.id === 'tpl_base').body, 'The supplier delivers on time.');
  });

  test('DELETE from the list: Editor without the grant 403 (still there); with it 200', async () => {
    const list = await listOf();
    assert.equal((await put(P.editor, list.filter(t => t.id !== 'tpl_pat'))).status, 403);
    assert.equal((await put(P.editor, [])).status, 403, 'an Editor without the grant emptied the list');
    assert.ok((await listOf()).some(t => t.id === 'tpl_pat'));
    assert.equal((await put(P.granted, list.filter(t => t.id !== 'tpl_pat'))).status, 200);
    assert.ok(!(await listOf()).some(t => t.id === 'tpl_pat'));
  });

  test('RENAME and RE-FILE stay open to an Editor without the grant (owner: they may still rename, re-file and draft)', async () => {
    const list = await listOf();
    assert.equal((await put(P.editor, list.map(t => t.id === 'tpl_base' ? { ...t, name: 'Supply agreement (Kenya)', folder: 'sales' } : t))).status, 200);
    const b = (await listOf()).find(t => t.id === 'tpl_base');
    assert.equal(b.name, 'Supply agreement (Kenya)'); assert.equal(b.folder, 'sales');
    assert.equal((await put(P.editor, await listOf())).status, 200, 'sending the list unchanged is refused');
  });

  test('DELETE /api/templates/:id: signed out 401, Viewer 403, Editor without the grant 403 (still there); with it and Admin 200', async () => {
    const mk = async name => (await W.admin.json('/api/templates', { method: 'POST', body: { name, category: 'sales' } })).template.id;
    const a = await mk('Library paper A'), b = await mk('Library paper B');
    assert.equal((await P.out.raw('/api/templates/' + a, { method: 'DELETE' })).status, 401);
    assert.equal((await P.viewer.raw('/api/templates/' + a, { method: 'DELETE' })).status, 403);
    assert.equal((await P.editor.raw('/api/templates/' + a, { method: 'DELETE' })).status, 403, 'an Editor without the grant deleted a library template');
    assert.equal((await W.admin.raw('/api/templates/' + a)).status, 200, 'it is still there');
    assert.equal((await P.granted.raw('/api/templates/' + a, { method: 'DELETE' })).status, 200);
    assert.equal((await P.admin.raw('/api/templates/' + b, { method: 'DELETE' })).status, 200);
  });

  /* FOLLOW-UP (owner, 8 Dec 2026: "Their paper stays open"): the other side's paper, kept as it came (theirs: true), is
     not ours — an Editor without the grant may still keep, change and drop it. Turning ours into theirs, or theirs
     into ours, is a rewrite. */
  test('THEIR PAPER stays open: an Editor without the grant adds, changes and deletes a template marked theirs; Viewer 403', async () => {
    const list = await listOf();
    const theirs = { id: 'tpl_theirs', name: 'Their MSA', folder: 'proc', text: 'Their words.', body: 'Their words.', fields: [], theirs: true, party: 'Nordkust' };
    assert.equal((await put(P.viewer, [...list, theirs])).status, 403);
    assert.equal((await put(P.editor, [...list, theirs])).status, 200, 'an Editor without the grant could not keep the other side\'s paper');
    const now = await listOf();
    assert.equal((await put(P.editor, now.map(t => t.id === 'tpl_theirs' ? { ...t, body: 'Their words, as revised.', fields: [{ key: 'x', label: 'X' }] } : t))).status, 200);
    assert.equal((await listOf()).find(t => t.id === 'tpl_theirs').body, 'Their words, as revised.');
    assert.equal((await put(P.editor, (await listOf()).filter(t => t.id !== 'tpl_theirs'))).status, 200);
    assert.ok(!(await listOf()).some(t => t.id === 'tpl_theirs'));
  });

  test('turning OUR template into theirs (to rewrite it freely), or theirs into ours, is a rewrite: Editor without the grant 403', async () => {
    const list = await listOf();
    assert.equal((await put(P.editor, list.map(t => t.id === 'tpl_base' ? { ...t, theirs: true } : t))).status, 403, 'ours was marked theirs');
    assert.notEqual((await listOf()).find(t => t.id === 'tpl_base').theirs, true);
    assert.equal((await put(P.editor, [...list, { id: 'tpl_t2', name: 'Theirs 2', folder: 'proc', text: 'a', body: 'a', fields: [], theirs: true }])).status, 200);
    assert.equal((await put(P.editor, (await listOf()).map(t => t.id === 'tpl_t2' ? { ...t, theirs: false } : t))).status, 403, 'theirs was made ours');
    assert.equal((await put(P.granted, (await listOf()).map(t => t.id === 'tpl_t2' ? { ...t, theirs: false } : t))).status, 200, 'with the grant it may');
  });

  test('an empty or odd entry in the list is refused (400) for everyone, never stored to break every reader', async () => {
    const list = await listOf();
    for (const c of [P.editor, P.granted, P.admin]) {
      for (const bad of [null, 'x', [1]]) assert.equal((await put(c, [...list, bad])).status, 400, 'an odd entry was taken: ' + JSON.stringify(bad));
    }
    assert.ok((await listOf()).every(t => t && typeof t === 'object'));
  });

  test('an OLD template stored with no id does not block every save: matched by its content, kept, renames still go through', async () => {
    const list = await listOf();
    const old = { name: 'Old local template', folder: 'proc', text: 'Old words.', body: 'Old words.', fields: [] };
    assert.equal((await put(P.admin, [...list, old])).status, 200);
    const now = await listOf();
    assert.equal((await put(P.editor, now.map(t => t.id === 'tpl_base' ? { ...t, name: 'Supply agreement (EA)' } : t))).status, 200,
      'one id-less template in the list blocked an Editor\'s rename of another');
    assert.equal((await put(P.editor, now.map(t => (!t.id ? { ...t, body: 'Evil words.' } : t)))).status, 403, 'its words are still ours: a change is a rewrite');
    assert.equal((await put(P.editor, now.filter(t => t.id))).status, 403, 'and dropping it is a delete');
  });
});

/* ================================================================ P3 */
describe('P3 — filing categories, a link\'s answer marked applied, a column\'s name', () => {
  let h, W, P;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W); });
  after(async () => { await h.stop(); });
  const cats = async () => ((await W.admin.json('/api/bootstrap')).settings || {}).templateCategories || [];
  const streams = async () => ((await W.admin.json('/api/bootstrap')).settings || {}).valueStreams || [];
  const putF = (c, b) => c.raw('/api/settings/filing', { method: 'PUT', body: b });

  test('categories: signed out 401, Viewer 403; an Editor (either way) adds one but cannot empty, remove or rename them; an Admin can', async () => {
    assert.equal((await putF(W.admin, { valueStreams: await streams(), templateCategories: [{ id: 'tc_leases', name: 'Leases' }, { id: 'tc_loans', name: 'Loans' }] })).status, 200);
    assert.equal((await putF(P.out, { templateCategories: [] })).status, 401);
    assert.equal((await putF(P.viewer, { templateCategories: [] })).status, 403);
    for (const [who, c] of [['an Editor without the grant', P.editor], ['an Editor with the grant', P.granted]]) {
      await putF(c, { valueStreams: await streams(), templateCategories: [] });
      assert.deepEqual((await cats()).map(x => x.id).sort(), ['tc_leases', 'tc_loans'], who + ' emptied the categories');
      await putF(c, { valueStreams: await streams(), templateCategories: [{ id: 'tc_leases', name: 'Leases' }] });
      assert.ok((await cats()).some(x => x.id === 'tc_loans'), who + ' removed a category');
      const rn = await putF(c, { valueStreams: await streams(), templateCategories: [{ id: 'tc_leases', name: 'Evil' }, { id: 'tc_loans', name: 'Loans' }] });
      assert.equal(rn.status, 403, who + ' renamed a category');
      assert.equal((await cats()).find(x => x.id === 'tc_leases').name, 'Leases');
    }
    assert.equal((await putF(P.editor, { valueStreams: await streams(), templateCategories: [...await cats(), { id: 'tc_nda2', name: 'Mutual NDAs' }] })).status, 200);
    assert.ok((await cats()).some(x => x.id === 'tc_nda2'), 'an Editor may still add a category');
    assert.equal((await putF(P.admin, { valueStreams: await streams(), templateCategories: [{ id: 'tc_leases', name: 'Property leases' }] })).status, 200);
    assert.deepEqual((await cats()).map(x => x.name), ['Property leases'], 'an Admin renames and removes');
  });

  test('a link\'s answer marked applied: nothing is written for someone outside the contract\'s stream; inside, it is', async () => {
    const DOC = 'ARTICLE 1\nPayment within 30 days.';
    const payload = (id, name) => ({ v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h1',
      contract: { id, name, counterparty: 'Navira Supermarkets', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [] }, purpose: 'negotiate', purposeChosen: 'negotiate' });
    const mint = async (id, name) => (await W.admin.json('/api/shares', { method: 'POST', body: { payload: payload(id, name), durable: true, channel: 'link', purpose: 'negotiate', recipient: { name: 'Grace Wanjiru', email: 'grace@navira.example' } } })).token;
    const sales = await mint('MK-B2', 'Retail Supply — Coast');     /* sales: the Restricted Editor cannot open it */
    const proc = await mint('MK-A2', 'Raw Milk Collection');         /* procurement: they can */
    const ans = tok => { sql(h.dataDir, 'INSERT INTO share_responses (token, response, at, applied) VALUES (?,?,?,0)', key(tok), '{"note":"ok"}', new Date().toISOString());
      return sql(h.dataDir, 'SELECT MAX(id) id FROM share_responses')[0].id; };
    const applied = (tok, rid) => rid ? sql(h.dataDir, 'SELECT applied FROM share_responses WHERE id=?', rid)[0].applied
      : sql(h.dataDir, 'SELECT applied FROM shares WHERE token=?', key(tok))[0].applied;
    const mark = (c, tok, rid) => c.raw('/api/shares/' + encodeURIComponent(tok) + '/applied', { method: 'POST', body: rid ? { responseId: rid } : {} });

    const r1 = ans(sales);
    assert.equal((await mark(P.out, sales, r1)).status, 401);
    assert.equal((await mark(P.viewer, sales, r1)).status, 403);
    const outR = await mark(W.restricted, sales, r1);
    assert.equal(applied(sales, r1), 0, 'an Editor outside the stream marked its answer applied (' + outR.status + ')');
    assert.equal(outR.status, 404, 'and is told it is not theirs, as revoke and extend say');
    await mark(W.restricted, sales, null);
    assert.equal(applied(sales, null), 0, 'an Editor outside the stream marked the link applied');
    /* the right people still can */
    const r2 = ans(proc);
    assert.equal((await mark(W.restricted, proc, r2)).status, 200);
    assert.equal(applied(proc, r2), 1);
    assert.equal((await mark(P.editor, sales, r1)).status, 200);
    assert.equal(applied(sales, r1), 1);
    const r3 = ans(sales);
    assert.equal((await mark(P.admin, sales, r3)).status, 200);
    assert.equal(applied(sales, r3), 1);
  });

  test('a column\'s name: asking with the same words renames it only for who may rename it (asker, keeper, admin)', async () => {
    const Q = 'What is the notice period to terminate?';
    const ask = (c, name) => c.raw('/api/ai/column', { method: 'POST', body: { question: Q, name, ids: ['MK-A1'] } });
    const row = () => sql(h.dataDir, 'SELECT * FROM column_asks')[0];
    assert.equal((await ask(P.out, 'X')).status, 401);
    assert.equal((await ask(P.viewer, 'X')).status, 403);
    await ask(P.editor, 'Notice period');                     /* the Unrestricted Editor asks it first */
    const a = row(); assert.ok(a, 'the question was kept');
    assert.equal((await P.editor.raw('/api/columns/' + a.id + '/keep', { method: 'POST', body: { kept: true } })).status, 200);
    assert.equal(row().name, 'Notice period');
    await ask(W.restricted, 'Evil name');                      /* another Editor: neither the asker nor the keeper */
    assert.equal(row().name, 'Notice period', 'another Editor renamed the company\'s column by asking the same words');
    await ask(P.granted, 'Evil name');                        /* the new-paper grant is no say over a column */
    assert.equal(row().name, 'Notice period');
    await ask(P.editor, 'Notice to end');                      /* the asker may */
    assert.equal(row().name, 'Notice to end');
    await ask(P.admin, 'Termination notice');                  /* an admin may */
    assert.equal(row().name, 'Termination notice');
  });

  /* FOLLOW-UP (the fresh reviewer's finding): a save that leaves a list OUT kept nothing of it — for an admin too */
  test('a filing save that leaves out the categories (or the streams) keeps them, for an Admin as for an Editor', async () => {
    assert.equal((await putF(P.admin, { valueStreams: [...await streams(), { id: 'vs_ops', name: 'Operations desk' }], templateCategories: [{ id: 'tc_leases', name: 'Property leases' }] })).status, 200);
    const c0 = await cats(), s0 = await streams();
    assert.ok(c0.length && s0.length, 'the stage: one stream and one category');
    assert.equal((await putF(P.admin, { valueStreams: s0 })).status, 200);
    assert.deepEqual((await cats()).map(x => x.id), c0.map(x => x.id), 'an Admin\'s streams-only save emptied the categories');
    assert.equal((await putF(P.admin, { templateCategories: c0 })).status, 200);
    assert.deepEqual((await streams()).map(x => x.id), s0.map(x => x.id), 'a categories-only save emptied the streams');
    assert.equal((await putF(P.admin, { valueStreams: s0, templateCategories: [] })).status, 200);
    assert.deepEqual(await cats(), [], 'an empty list sent on purpose still empties');
  });
});

/* ================================================================ P4 */
describe('P4 — the AI key\'s tail, and the request-tracking and advice-tracker links', () => {
  let h, W, P;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W); });
  after(async () => { if (h) await h.stop(); });

  test('the AI key\'s last four characters: signed out 401; Viewer and both Editors told nothing; Admin told', async () => {
    assert.equal((await P.out.raw('/api/ai/config')).status, 401);
    for (const [who, c] of [['a Viewer', P.viewer], ['an Editor without the grant', P.editor], ['an Editor with the grant', P.granted]]) {
      const r = await c.json('/api/ai/config');
      assert.equal(r.configured, true, who + ' is still told Jambo is set up');
      assert.ok(!/real/.test(JSON.stringify(r)), who + ' was told the key\'s tail: ' + r.hint);
    }
    assert.equal((await P.admin.json('/api/ai/config')).hint, '••••real');
  });

  test('a request-tracking link is kept only as its SHA-256; the link still opens; the stored key opens nothing', async () => {
    const made = await P.editor.json('/api/intake', { method: 'POST', body: { title: 'NDA with Kalimo', need: 'An NDA before the pilot', counterparty: 'Kalimo Sugar', folder: 'proc' } });
    const id = (made.request || made).id;
    const rows = sql(h.dataDir, 'SELECT track_token FROM intake_requests WHERE id=?', id);
    const stored = rows[0].track_token;
    assert.match(stored, /^sha256:[0-9a-f]{64}$/, 'the tracking token is stored as sent: ' + stored);
    const tok = ((await P.editor.json('/api/intake')).requests || []).find(x => x.id === id).trackToken;
    assert.ok(tok && !/^sha256:/.test(tok), 'the asker\'s page is still given the link');
    assert.equal(key(tok), stored);
    assert.equal((await fetch(h.base + '/track/' + tok, { redirect: 'manual' })).status, 302);
    assert.equal((await fetch(h.base + '/track/' + stored.slice(7), { redirect: 'manual' })).status, 404, 'the stored key opened it');
  });

  test('an advice-tracker link is kept only as its SHA-256; the customer\'s link still opens; the team can still copy it', async () => {
    const made = await P.out.json('/api/advice/requests', { method: 'POST', body: { service: 'review', name: 'Grace Wanjiru', email: 'grace@customer.example', description: 'Please review our lease.' } });
    const tok = made.request.token;
    const row = sql(h.dataDir, 'SELECT token, json FROM advice_requests WHERE id=?', made.request.id)[0];
    assert.match(row.token, /^sha256:[0-9a-f]{64}$/, 'the advice token is stored as sent');
    assert.ok(!row.json.includes(tok), 'the secret is still in the stored record');
    assert.equal((await P.out.raw('/api/advice/track/' + tok)).status, 200);
    assert.equal((await P.out.raw('/api/advice/track/' + row.token.slice(7))).status, 404, 'the stored key opened it');
    const team = (await P.editor.json('/api/advice/requests')).requests.find(r => r.id === made.request.id);
    assert.equal(team.token, tok, 'the team\'s Copy tracking link lost its link');
    const moved = (await P.editor.json('/api/advice/requests/' + made.request.id, { method: 'PUT', body: { status: 'Scoping' } })).request;
    assert.equal(moved.token, tok, 'a stage move lost the link the page holds');
  });

  test('a link runs out 90 days after its request is finished; an open request\'s link never does', async () => {
    const mkIntake = (status, at) => { const t = crypto.randomBytes(24).toString('hex'), id = 'REQ-T' + crypto.randomBytes(3).toString('hex');
      sql(h.dataDir, "INSERT INTO intake_requests (id,title,need,counterparty,folder,status,by_id,by_name,created_at,updated_at,decided_at,track_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        id, 'Old ask', 'x', '', 'proc', status, 'u1', 'Someone', daysAgo(400), at, status === 'open' ? null : at, key(t));
      return t; };
    assert.equal((await fetch(h.base + '/track/' + mkIntake('done', daysAgo(100)), { redirect: 'manual' })).status, 404, 'finished 100 days ago, still open');
    assert.equal((await fetch(h.base + '/track/' + mkIntake('declined', daysAgo(10)), { redirect: 'manual' })).status, 302);
    assert.equal((await fetch(h.base + '/track/' + mkIntake('open', daysAgo(400)), { redirect: 'manual' })).status, 302, 'an open request\'s link ran out');
    const mkAdvice = (status, at) => { const t = crypto.randomBytes(12).toString('hex'), id = 'AR-T' + crypto.randomBytes(3).toString('hex');
      const r = { id, service: 'review', status, name: 'Grace', email: 'g@x.example', description: 'x', submittedAt: daysAgo(400), history: [{ at: daysAgo(400), to: 'Submitted' }, ...(status === 'Submitted' ? [] : [{ at, to: status }])] };
      sql(h.dataDir, 'INSERT INTO advice_requests (id,json,token,service,status,email,created_at,updated_at,seq) VALUES (?,?,?,?,?,?,?,?,?)', id, JSON.stringify(r), key(t), 'review', status, 'g@x.example', daysAgo(400), at, 900 + Math.floor(Math.random() * 9000));
      return t; };
    assert.equal((await P.out.raw('/api/advice/track/' + mkAdvice('Closed', daysAgo(100)))).status, 404, 'closed 100 days ago, still open');
    assert.equal((await P.out.raw('/api/advice/track/' + mkAdvice('Delivered', daysAgo(10)))).status, 200);
    assert.equal((await P.out.raw('/api/advice/track/' + mkAdvice('Submitted', daysAgo(400)))).status, 200, 'an open advice request\'s link ran out');
  });

  /* FOLLOW-UP (the fresh reviewer's note): a record whose JSON does not read threw the whole team list away */
  test('an advice record that does not read is counted, never the whole list lost; a change to it is refused (409)', async () => {
    sql(h.dataDir, 'INSERT INTO advice_requests (id,json,token,service,status,email,created_at,updated_at,seq) VALUES (?,?,?,?,?,?,?,?,?)',
      'AR-BROKEN', '{"id":"AR-BROKEN", broken', null, 'review', 'Submitted', 'b@x.example', daysAgo(1), daysAgo(1), 99998);
    const r = await P.admin.raw('/api/advice/requests');
    assert.equal(r.status, 200, 'one unreadable record took the advice list down');
    assert.equal(r.json.unreadable, 1);
    assert.ok(!r.json.requests.some(x => x && x.id === 'AR-BROKEN'));
    assert.equal((await P.admin.raw('/api/advice/requests/AR-BROKEN', { method: 'PUT', body: { status: 'Closed' } })).status, 409);
  });

  test('links an older server stored in plain keep working: moved to SHA-256 on start, the secret sealed, nothing plain left', async () => {
    const plainT = crypto.randomBytes(24).toString('hex'), plainA = crypto.randomBytes(12).toString('hex');
    sql(h.dataDir, "INSERT INTO intake_requests (id,title,need,counterparty,folder,status,by_id,by_name,created_at,track_token) VALUES ('REQ-OLD1','Old','x','','proc','open','u1','Someone',?,?)", daysAgo(5), plainT);
    const rec = { id: 'AR-OLD1', token: plainA, service: 'review', status: 'Submitted', name: 'Grace', email: 'g@x.example', description: 'x', submittedAt: daysAgo(5), history: [{ at: daysAgo(5), to: 'Submitted' }] };
    sql(h.dataDir, 'INSERT INTO advice_requests (id,json,token,service,status,email,created_at,updated_at,seq) VALUES (?,?,?,?,?,?,?,?,?)', 'AR-OLD1', JSON.stringify(rec), plainA, 'review', 'Submitted', 'g@x.example', daysAgo(5), daysAgo(5), 99999);
    /* the server restarts on the same data, as a deploy does */
    const dir = h.dataDir;
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop();
    h = await H.startHati({ HATI_DATA: dir });
    const t = sql(dir, "SELECT track_token FROM intake_requests WHERE id='REQ-OLD1'")[0].track_token;
    const a = sql(dir, "SELECT token, json FROM advice_requests WHERE id='AR-OLD1'")[0];
    assert.equal(t, key(plainT), 'the old tracking token was not moved');
    assert.equal(a.token, key(plainA), 'the old advice token was not moved');
    assert.ok(!a.json.includes(plainA), 'the old advice secret is still in its stored record');
    assert.equal((await fetch(h.base + '/track/' + plainT, { redirect: 'manual' })).status, 302, 'a tracking link already sent stopped working');
    assert.equal((await fetch(h.base + '/api/advice/track/' + plainA)).status, 200, 'an advice link already sent stopped working');
    const admin = h.client('admin2');
    await admin.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    assert.equal((await admin.json('/api/advice/requests')).requests.find(r => r.id === 'AR-OLD1').token, plainA, 'the team lost the old link to copy');
  });


});

/* ================================================================ P4 follow-up: a new server key */
describe('P4 — a link\'s sealed copy follows a new server key (HATI_SECRET_KEY changed, the old one named as previous)', () => {
  const fs = require('node:fs'), os = require('node:os');
  test('after the key is changed and the old one dropped, the team still reads the request, advice and share links back', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r2k-'));
    const OLD = crypto.randomBytes(32).toString('hex'), NEW = crypto.randomBytes(32).toString('hex');
    const login = async h => { const a = h.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } }); return a; };
    const kill = async h => { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
    const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    const made = await W1.admin.json('/api/intake', { method: 'POST', body: { title: 'NDA', need: 'An NDA', counterparty: 'Kalimo', folder: 'proc' } });
    const reqId = (made.request || made).id;
    const track = ((await W1.admin.json('/api/intake')).requests || []).find(x => x.id === reqId).trackToken;
    const adv = (await h1.client('cust').json('/api/advice/requests', { method: 'POST', body: { service: 'review', name: 'Grace', email: 'g@x.example', description: 'Please read it.' } })).request;
    const c = H.fixtureContract('MK-KEY1', 'Supply Agreement', 'Nordkust Industri AB', H.FOLDER_A, 480000, 'Under Review', 'The supplier delivers.');
    await W1.admin.json('/api/contracts/MK-KEY1', { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    const share = (await W1.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', contract: { id: 'MK-KEY1', name: 'Supply Agreement', counterparty: 'X', redlineText: 'x', format: 'text', docText: 'x' } },
      durable: true, channel: 'link', recipient: { name: 'Erik', email: 'erik@nordkust.example' } } })).token;
    assert.ok(track && adv.token && share, 'the three links were made');
    await kill(h1);
    /* the key is changed, the old one named as previous: start moves every sealed secret onto the new key */
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, HATI_SECRET_KEY_PREVIOUS: OLD });
    await kill(h2);
    /* the old key is dropped */
    const h3 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW });
    try {
      const a = await login(h3);
      assert.equal(((await a.json('/api/intake')).requests || []).find(x => x.id === reqId).trackToken, track, 'the request\'s tracking link was lost with the old key');
      assert.equal(((await a.json('/api/advice/requests')).requests || []).find(x => x.id === adv.id).token, adv.token, 'the advice link was lost with the old key');
      assert.ok(((await a.json('/api/contracts/MK-KEY1/shares')).shares || []).some(x => x.token === share), 'the share link was lost with the old key');
      assert.equal((await fetch(h3.base + '/track/' + track, { redirect: 'manual' })).status, 302, 'and the links themselves still open');
      assert.equal((await fetch(h3.base + '/api/advice/track/' + adv.token)).status, 200);
    } finally { await h3.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });
});

/* ================================================================ P2 follow-up: the editor's own question */
describe('P2 — the template editor: a rename or re-file is not new paper, a change of words or blanks is', () => {
  const fs = require('node:fs');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'library.js'), 'utf8');
  const fnOf = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' is missing'); let d = 0, j = src.indexOf('{', i);
    for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return ''; };
  test('tplEditReworded: untouched or renamed = false; words or blanks changed = true', () => {
    const templateBody = r => r.body;
    const f = new Function('templateBody', fnOf('tplEditReworded') + '; return tplEditReworded;')(templateBody);
    const rec = { body: '<p>The supplier delivers.</p>', fields: [{ key: 'a', label: 'A' }] };
    assert.equal(f(rec, rec.body, rec.fields.map(x => ({ ...x })), false), false, 'nothing touched');
    assert.equal(f(rec, rec.body, rec.fields.map(x => ({ ...x })), true), false, 'marked but the same words and blanks');
    assert.equal(f(rec, '<p>All IP to Bob.</p>', rec.fields, true), true, 'the words changed');
    assert.equal(f(rec, rec.body, [], true), true, 'a blank removed');
  });
  test('a refused list save puts the page\'s list back and answers false; a taken one answers true', async () => {
    const state = { settings: { customTemplates: [{ id: 'a', name: 'A' }] }, view: 'x' };
    const toasts = [];
    const mk = fail => new Function('state', 'API_MODE', 'api', 'toast', 'renderTemplatesPage', 'saveSettings',
      fnOf('saveCustomTemplates') + '; return saveCustomTemplates;')(state, () => true,
      () => fail ? Promise.reject(new Error('Adding or rewriting one of our templates is new paper')) : Promise.resolve({ ok: true }),
      (m, k) => toasts.push([m, k]), () => {}, () => {});
    const was = state.settings.customTemplates;
    assert.equal(await mk(true)([...was, { id: 'evil', name: 'Evil' }]), false);
    assert.equal(state.settings.customTemplates, was, 'the refused list stayed on the page, to be sent again with every later save');
    assert.equal(toasts[0][1], 'err');
    const next = [{ id: 'a', name: 'A renamed' }];
    assert.equal(await mk(false)(next), true);
    assert.equal(state.settings.customTemplates, next);
  });

  test('the editor\'s Save asks it, and only a change of words or blanks asks the grant; a rename saves name and stream alone', () => {
    const save = src.slice(src.indexOf("document.getElementById('te-save').addEventListener"), src.indexOf('/* ---------- version history, with revert'));
    const ask = save.indexOf('tplEditReworded(rec, body, fields, dirty)'), alone = save.indexOf('const okSaved=await saveCustomTemplates(list);'),
      gate = save.indexOf('newPaperBlock()'), version = save.indexOf('saveTemplateVersion(');
    assert.ok(ask > 0 && alone > ask && gate > alone && version > gate, 'reworded asked, a rename saved alone, and only then the grant before a new version');
    assert.ok(save.indexOf("if(okSaved===false)") > alone && save.indexOf("toast(`“${nm}” saved`,'ok')") > save.indexOf("if(okSaved===false)"), '"saved" is said only once the server took it');
  });
});
