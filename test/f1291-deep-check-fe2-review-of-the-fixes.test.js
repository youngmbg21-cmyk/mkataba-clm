/* DEEP CHECK ROUND 5 — fresh eyes on the fixes (29 Nov 2026). Each found against the first cut of the round's fixes
   and fixed before the push. Run: node --test test/f1291-deep-check-fe2-review-of-the-fixes.test.js
   a  the trail stamped by the server never repeats: the page keeps its own unstamped copy (srvAuditSays)
   b  their step is ticked only by an answer bound to it — never by `by` naming someone who signed another step
   c  their signature matches its answer by name, time AND address
   d  a pasted code's stamp (enteredBy) survives the next ordinary save; a stored signature stands as filed
   e  a signature of ours with our address and a colleague's name is refused
   f  a step of ours renamed to the caller in the same save that ticks it is refused (the stored step says whose)
   g  a missing owner is not filled with the raiser's name and one's own id
   h  a hash written onto a record under review does not make it executed
   i  a status emptied is refused */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
const { plantContract, fixtureContract } = require('./helpers');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('a the trail does not repeat lines on later saves', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-B2');
  const mine = c;                                   // the page's own copy, kept between saves
  mine.audit = (mine.audit || []).concat([{ at: iso(), user: 'Unrestricted Legal', action: 'Edited', detail: 'one' }]);
  let r = await put(W.unrestricted, mine, v); assert.equal(r.status, 200); v = r.json.version;
  mine.audit = mine.audit.concat([{ at: iso(), user: 'Unrestricted Legal', action: 'Edited', detail: 'two' }]);
  r = await put(W.unrestricted, mine, v); assert.equal(r.status, 200); v = r.json.version;
  r = await put(W.unrestricted, mine, v); assert.equal(r.status, 200);
  [c] = await get(W.admin, 'MK-B2');
  const said = c.audit.filter(a => a.action === 'Edited').map(a => a.detail);
  assert.deepEqual(said, ['one', 'two'], 'each line once');
});

test('b their second step is not ticked by naming the first signer', async () => {
  const id = 'MK-FB1';
  await plantContract(h, W.admin, { ...fixtureContract(id, 'Two of theirs', 'Acme', 'proc', 1000, 'Under Review', 'Article 1\n\nx'),
    signerPlan: [{ id: 'S3', party: 'counterparty', order: 1, name: 'Their MD', email: 'md@acme.co', signed: true, at: iso(), by: 'Their MD' },
      { id: 'S4', party: 'counterparty', order: 2, name: 'Their FD', email: 'fd@acme.co', signed: false }],
    signatures: [{ party: 'counterparty', name: 'Their MD', email: 'md@acme.co', at: iso(), method: 'share-link' }] });
  const [c, v] = await get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(s => s.id === 'S4' ? { ...s, signed: true, at: iso(), by: 'Their MD' } : s);
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('d a stored signature stands as filed (party, fingerprint, the code stamp)', async () => {
  const id = 'MK-FD1';
  await plantContract(h, W.admin, { ...fixtureContract(id, 'Code signed', 'Acme', 'proc', 1000, 'Under Review', 'Article 1\n\nx'),
    signatures: [{ party: 'counterparty', name: 'Grace', email: 'g@acme.co', at: '2026-11-01T00:00:00.000Z', method: 'share-link',
      enteredBy: { id: 'u1', name: 'Amina Otieno' }, assurance: 'pasted-code', docHash: 'real' }] });
  const [c, v] = await get(W.unrestricted, id);
  c.signatures = c.signatures.map(s => { const x = { ...s, party: 'first', docHash: 'forged', verified: true }; delete x.enteredBy; delete x.assurance; return x; });
  await put(W.unrestricted, c, v);
  const [after_] = await get(W.admin, id);
  const s = after_.signatures[0];
  assert.equal(s.party, 'counterparty'); assert.equal(s.docHash, 'real'); assert.equal(s.assurance, 'pasted-code'); assert.ok(s.enteredBy);
});

test('e our address with a colleague\'s name is refused', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [{ party: 'internal', name: 'Amina Otieno', email: 'everything@example.co.ke', at: iso(), method: 'session-authenticated', form: 'typed' }];
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('f a step renamed to the caller and ticked in one save is refused', async () => {
  const id = 'MK-FF1';
  await plantContract(h, W.admin, { ...fixtureContract(id, 'Chair signs', 'Acme', 'proc', 1000, 'Under Review', 'Article 1\n\nx'),
    signerPlan: [{ id: 'C1', party: 'internal', order: 1, name: 'The Chair', email: 'chair@example.co.ke', signed: false }] });
  const [c, v] = await get(W.unrestricted, id);
  c.signerPlan = [{ ...c.signerPlan[0], name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: true, at: iso() }];
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('g a missing owner is not filled with the raiser\'s name and one\'s own id', async () => {
  const id = 'MK-FG1';
  await plantContract(h, W.admin, { ...fixtureContract(id, 'Nobody owns', 'Acme', 'proc', 1000, 'Under Review', 'Article 1\n\nx'),
    audit: [{ at: iso(), user: 'Amina Otieno', action: 'Created', detail: 'made' }] });
  const [c, v] = await get(W.unrestricted, id);
  c.owner = { id: W.users.unrestricted.id, name: 'Amina Otieno' };
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('h a hash written onto a record under review does not make it executed', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-A2');
  c.hash = 'f'.repeat(64);
  assert.equal((await put(W.unrestricted, c, v)).status, 409);
});

test('i a status emptied is refused', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-A2');
  c.status = '';
  assert.equal((await put(W.unrestricted, c, v)).status, 400);
});

test('c their signature with the answer\'s name and time but another address is refused', async () => {
  const id = 'MK-FC1';
  const at = '2026-11-02T00:00:00.000Z';
  await plantContract(h, W.admin, { ...fixtureContract(id, 'Answered', 'Acme', 'proc', 1000, 'Under Review', 'Article 1\n\nx') });
  const sqlite = require('node:sqlite'); const d = new sqlite.DatabaseSync(require('node:path').join(h.dataDir, 'hati.db'));
  try {
    const cols = d.prepare('PRAGMA table_info(shares)').all().map(x => x.name);
    const row = { token: 'tok-fc1', contract_id: id, response: JSON.stringify({ action: 'sign', name: 'Grace', email: 'g@acme.co', at }) };
    const extra = cols.includes('created_at') ? { created_at: at } : {};
    const all = { ...row, ...extra };
    const notNull = d.prepare('PRAGMA table_info(shares)').all().filter(x => x.notnull && x.dflt_value == null && !(x.name in all) && !x.pk);
    for (const x of notNull) all[x.name] = /int/i.test(x.type) ? 0 : '';
    const keys = Object.keys(all);
    d.prepare(`INSERT INTO shares (${keys.join(',')}) VALUES (${keys.map(k => '@' + k).join(',')})`).run(all);
  } finally { d.close(); }
  const [c, v] = await get(W.unrestricted, id);
  c.signatures = [{ party: 'counterparty', name: 'Grace', email: 'fd@elsewhere.co', at, method: 'share-link' }];
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});
