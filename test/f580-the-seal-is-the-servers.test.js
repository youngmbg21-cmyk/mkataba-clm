/* f580 — THE SEAL IS THE SERVER'S (D4, the owner's decision, 8 Oct 2026).
   ============================================================
   "Seal on the server, recorded as HaTi (System), not whoever opened the app."
   The functional review of 9 Oct found the seal, the trail lines and the
   executed copies waiting for whichever colleague's browser next polled — and
   that bystander named as the signatory. Measured here on the server alone,
   with no browser anywhere:

     (1) the counterparty signs LAST on their link: the server files the
         signature, seals as HaTi with sealString's own string, names our own
         signer as the signatory, writes the trail, marks the answer filed
         (applied=2, listed as serverFiled) and sends the copies — the trail
         saying they wait in the outbox, because email is not set up (B16);
     (2) a page holding the record from before cannot save over the seal, and
         a later save does not unfile the copies;
     (3) a frozen copy drawn from wording that has since moved is NOT sealed
         from; the next save that carries a fresh one is, by HaTi;
     (4) the counterparty signs FIRST: the server files it, logged as a
         "Signature" and not a countersignature (B17), and our last signature
         is sealed in the save that carries it;
     (5) no route: our signature seals on its save, as it always did — by HaTi;
     (6) an older page that sealed for itself is re-sealed by the server.
   Run: node --test test/f580-the-seal-is-the-servers.test.js */
const { describe, test, before, after } = require('node:test');
const { shareKey } = require('./helpers');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A, plantContract } = require('./helpers');

const DOC = '1. TERM\nThis Agreement runs for twelve (12) months.\n2. PAYMENT\nInvoices are payable within thirty (30) days.';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
/* sealString (js/core.js), copied by hand ON PURPOSE: the server's twin must
   agree with the browser's, and a test that imported the server's own would
   only prove it agrees with itself. */
const sealString = c => {
  const content = c.source === 'upload' ? 'file:' + ((c.upload && c.upload.fileHash) || '') : 'text:' + ((c.execution && c.execution.textHash) || '');
  const base = { id: c.id, firstParty: (c.execution && c.execution.firstParty), counterparty: c.counterparty,
    value: c.value, valueType: c.valueType, content, signedAt: (c.execution && c.execution.at) || '' };
  if (Number(c.sealVersion || 0) >= 2) base.sigs = (c.signatures || []).map(s => ({ name: s.name || '', at: s.at || '', form: s.form || s.method || '', imageHash: s.imageHash || '' }));
  /* v4 (Rule 8 deep audit D11/D12, 8 Dec 2026): the deal's title, end date, our entity and the signers too, keyed */
  if (Number(c.sealVersion || 0) >= 4) return JSON.stringify({ v: 4, ...base, name: String(c.name || ''), expiry: String(c.expiry || ''),
    party: String((c.party && typeof c.party === 'object' ? c.party.name : c.party) || ''),
    signers: (c.signatures || []).map(s => ({ name: s.name || '', title: s.title || '', party: s.party || '', email: s.email || '' })) });
  return JSON.stringify(base);
};
/* a keyed seal is an HMAC with the server's integrity key (the test server's, from helpers) */
const sealHash = c => Number(c.sealVersion || 0) >= 4
  ? crypto.createHmac('sha256', require('./helpers').TEST_INTEGRITY_KEY).update(sealString(c), 'utf8').digest('hex') : sha(sealString(c));
const prep = (html, extra) => ({ html, format: 'text', hashMode: 'text', textHash: sha(html), firstParty: 'Highland Corporate Ltd',
  esignature: 'Signed electronically', ver: { text: DOC, canon: DOC, format: 'text', body: DOC }, ...(extra || {}) });
const ourSig = at => ({ party: 'internal-planned', name: 'Amina Otieno', title: 'Director', email: 'admin@example.co.ke',
  at, method: 'session-authenticated', form: 'typed', typedName: 'Amina Otieno' });
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('f580 — the seal is the server\'s', () => {
  let h, W, sqlite;
  const db = () => { const d = new sqlite.DatabaseSync(require('node:path').join(h.dataDir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
  const put = (c, v) => W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: v } });
  const putRaw = (c, v) => W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: v } });
  const get = id => W.admin.json('/api/contracts/' + id);
  const mint = (id, signerId) => W.admin.json('/api/shares', { method: 'POST', body: {
    payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(),
      docHash: 'h1', purpose: 'sign', purposeChosen: 'sign',
      contract: { id, name: 'Supply Agreement', counterparty: 'Juno Limited', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [], changes: [] } },
    channel: 'link', purpose: 'sign', signerId, recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' } } });
  const theySign = async (token, email) => h.client('them-' + token.slice(0, 6)).raw('/api/shares/' + token + '/respond', { method: 'POST', body: {
    v: 1, kind: 'hati-response', action: 'sign', name: 'Grace Njeri', title: 'Legal Counsel', email: email || 'grace@client.co.ke',
    at: new Date().toISOString(), signatureForm: 'drawn', signatureImage: PNG, signatureImageHash: sha(PNG) } });
  const contract = (id, plan, extra) => ({ ...fixtureContract(id, 'Supply Agreement', 'Juno Limited', FOLDER_A, 480000, 'Under Review', DOC),
    signerPlan: plan, ...(extra || {}) });

  before(async () => {
    sqlite = require('node:sqlite');
    h = await startHati();
    W = await seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('(1) their last signature seals the record on the server, as HaTi, and the copies go', async () => {
    const at = '2026-10-08T09:00:00.000Z';
    const c = contract('MK-SL1', [
      { id: 'sg-us', party: 'internal', order: 1, name: 'Amina Otieno', role: 'Director', email: 'admin@example.co.ke', signed: true, at },
      { id: 'sg-cp', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }],
      { signatures: [ourSig(at)], sealPrep: prep('<p>' + DOC + '</p>') });
    await put(c, 0);
    const held = await get('MK-SL1');
    /* RE-POINTED (Deep Check R8-1, 29 Nov 2026): over stored words the page's copy is never kept — the server draws the
       words as they stand at the seal */
    assert.ok(!(held.sealPrep && held.sealPrep.html), 'a copy the page sent over stored words is not what the server will seal (only its look and clock are kept)');
    const s = await mint('MK-SL1', 'sg-cp');
    const r = await theySign(s.token);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const x = await get('MK-SL1');
    assert.equal(x.status, 'Signed', 'sealed the moment the signature landed — no browser opened');
    assert.equal(x.execution.by, 'HaTi');
    assert.equal(x.execution.hashMode, 'plain', 'the server drew the copy itself (R8-1)');
    assert.equal(x.execution.textHash, sha(require('../js/sealtext.js').sealPlainText(x.execution.html)));
    assert.ok(/thirty \(30\) days/.test(x.execution.html), 'the copy is the stored words');
    assert.equal(x.sealVersion, 4, 'a new seal is the keyed v4 (Rule 8 D11)');
    assert.equal(x.hash, sealHash(x), 'the seal is the keyed v4 string, with the server\'s key');
    assert.equal(x._sealRecordOk, true, 'and the server, which holds the key, says it verifies — the page\'s Verify takes that answer');
    assert.equal(x.signatory, 'Amina Otieno (Director)', 'our own signer, never a bystander');
    assert.equal(x.signatures.length, 2);
    assert.ok(x.signerPlan.every(p => p.signed), 'their row is marked signed');
    assert.ok(!x.sealPrep, 'the prep is gone once it became the seal');
    assert.ok(x.audit.some(a => a.user === 'HaTi' && a.action === 'Signed'), 'the seal\'s trail line is HaTi\'s');
    assert.ok(x.audit.some(a => a.user === 'HaTi' && a.action === 'Countersigned' && /Grace Njeri/.test(a.detail)),
      'we signed first, so theirs is a countersignature');
    assert.ok((x.versions || []).some(v => v.label === 'Signed & sealed' && v.by === 'HaTi'));
    const pend = await W.admin.json('/api/shares/pending');
    const mine = pend.find(p => p.token === s.token);
    assert.ok(mine && mine.serverFiled === true, 'listed so every page catches up, marked as filed by the server');
    let y = null;
    for (let i = 0; i < 40 && !(y && y.distribution); i++) { await wait(100); y = await get('MK-SL1'); }
    assert.ok(y.distribution && y.distribution.fully === true, 'the executed copies went from the server');
    const line = y.audit.filter(a => a.action === 'Distributed').pop();
    assert.ok(line && line.user === 'HaTi', 'the server wrote the line');
    assert.match(line.detail, /waiting in the outbox for \d recipient\(s\) — email is not set up/, 'B16: says what happened, not "emailed"');
    assert.doesNotMatch(line.detail, /emailed to/);
  });

  test('(2) a page from before the seal cannot save over it, and a later save keeps the copies on file', async () => {
    const x = await get('MK-SL1');
    const stale = { ...x, status: 'Under Review', hash: null }; delete stale._v;
    const r = await putRaw(stale, x._v - 2);
    assert.equal(r.status, 409);
    const fresh = await get('MK-SL1'); const v = fresh._v; delete fresh._v; delete fresh.distribution;
    fresh.notes = 'a note after signing';
    await put(fresh, v);
    const back = await get('MK-SL1');
    assert.ok(back.distribution && back.distribution.fully === true, 'the stored delivery receipt is not unfiled');
    assert.equal(back.hash, x.hash);
  });

  /* RE-POINTED IN PLACE 9 Oct 2026 (Young: "teach the server to build the
     final copy of the sealed contract itself, without needing a browser").
     The stale copy is still never sealed from — but where the wording is
     stored as words the server now draws a fresh copy of THOSE words itself
     and seals at once, instead of waiting for somebody to open HaTi. */
  test('(3) a frozen copy drawn from wording that has since moved is not sealed from — the server draws the words as they stand', async () => {
    const c = contract('MK-SL2', [
      { id: 'sg-us', party: 'internal', order: 1, name: 'Amina Otieno', role: 'Director', email: 'admin@example.co.ke', signed: false },
      { id: 'sg-cp', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }],
      { sealPrep: prep('<p>old</p>') });
    await put(c, 0);
    const v1 = (await get('MK-SL2'))._v;
    const moved = { ...c, redlineText: DOC + '\n3. NOTICES\nIn writing.' };
    await put(moved, v1);
    const at = new Date().toISOString();
    const signed = { ...moved, signerPlan: moved.signerPlan.map(p => p.id === 'sg-us' ? { ...p, signed: true, at } : p), signatures: [ourSig(at)] };
    await put(signed, v1 + 1);
    const s = await mint('MK-SL2', 'sg-cp');
    assert.equal((await theySign(s.token)).status, 200);
    const x = await get('MK-SL2');
    assert.equal(x.status, 'Signed', 'sealed the moment their signature landed, with nobody opening HaTi');
    assert.equal(x.execution.by, 'HaTi');
    assert.ok(!/>old</.test(x.execution.html), 'never sealed over the copy of other words');
    assert.ok(/NOTICES/.test(x.execution.html) && /In writing\./.test(x.execution.html), 'the copy is the words as they stand');
    assert.equal(x.execution.hashMode, 'plain', 'fingerprinted with the reading both hosts share');
    const { sealPlainText } = require('../js/sealtext.js');
    assert.equal(x.execution.textHash, sha(sealPlainText(x.execution.html)), 'and the fingerprint is that reading of that copy');
    assert.equal(x.hash, sealHash(x), 'the seal is sealString\'s');
    assert.ok(!x.audit.some(a => a.action === 'Seal waiting'), 'nothing waited');
    assert.ok(x.versions.some(v => v.label === 'Signed & sealed'), 'the sealed wording is kept as a version');
  });

  test('(3b) a paper drawn from the record by the page still waits for the page — and the reminder round seals what it can', async () => {
    const tpl = { ...contract('MK-SL2B', [
      { id: 'sg-us', party: 'internal', order: 1, name: 'Amina Otieno', role: 'Director', email: 'admin@example.co.ke', signed: false },
      { id: 'sg-cp', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }],
      { sealPrep: prep('<p>old</p>') }), redlineText: '', format: 'text', template: 'NDA' };
    await put(tpl, 0);
    const v1 = (await get('MK-SL2B'))._v;
    const moved = { ...tpl, value: 520000 };
    await put(moved, v1);
    const at = new Date().toISOString();
    await put({ ...moved, signerPlan: moved.signerPlan.map(p => p.id === 'sg-us' ? { ...p, signed: true, at } : p), signatures: [ourSig(at)] }, v1 + 1);
    const s = await mint('MK-SL2B', 'sg-cp');
    assert.equal((await theySign(s.token)).status, 200);
    const x = await get('MK-SL2B');
    assert.notEqual(x.status, 'Signed', 'no words stored, so nothing the server can draw — never sealed over the old copy');
    assert.ok(x.audit.some(a => a.action === 'Seal waiting'), 'and the trail says it waits');
    const v = x._v; delete x._v;
    const r = await put({ ...x, sealPrep: prep('<p>the template paper</p>') }, v);
    assert.equal(r.sealed, true, 'the save carrying the page\'s copy is sealed — by the server');
  });

  test('(4) they sign first: filed as a Signature (B17); our last signature seals on its save', async () => {
    const c = contract('MK-SL3', [
      { id: 'sg-cp', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
      { id: 'sg-us', party: 'internal', order: 2, name: 'Amina Otieno', role: 'Director', email: 'admin@example.co.ke', signed: false }]);
    await put(c, 0);
    const s = await mint('MK-SL3', 'sg-cp');
    assert.equal((await theySign(s.token)).status, 200);
    const x = await get('MK-SL3');
    assert.notEqual(x.status, 'Signed');
    const line = x.audit.find(a => /Grace Njeri/.test(a.detail || '') && /share link/.test(a.detail || ''));
    assert.ok(line, 'filed on the server');
    assert.equal(line.action, 'Signature', 'nobody on our side had signed — it is not a countersignature');
    const d = db(); const row = d.prepare('SELECT applied FROM shares WHERE token=?').get(shareKey(s.token)); d.close();
    assert.equal(row.applied, 2);
    const at = new Date().toISOString();
    const v = x._v; delete x._v;
    x.signerPlan = x.signerPlan.map(p => p.id === 'sg-us' ? { ...p, signed: true, at, by: 'Amina Otieno' } : p);
    x.signatures = x.signatures.concat([ourSig(at)]);
    x.sealPrep = prep('<p>' + DOC + '</p>');
    const r = await put(x, v);
    assert.equal(r.sealed, true);
    const y = await get('MK-SL3');
    assert.equal(y.status, 'Signed'); assert.equal(y.execution.by, 'HaTi');
    assert.equal(y.hash, sealHash(y));
  });

  /* REVERSED (Deep Check R6-3, owner's ruling 29 Nov 2026: "a paper signed by one side alone never seals"): with no
     route, our signature sealed the contract on its save. Now the signature is refused until both sides are named,
     and nothing is sealed. */
  test('(5) no route: our signature is refused until both sides are named, and nothing seals', async () => {
    const at = new Date().toISOString();
    const c = { ...contract('MK-SL4', []), counterparty: '', signatures: [] };
    await put(c, 0);
    const x = await get('MK-SL4'); const v = x._v; delete x._v;
    x.signatures = [{ party: 'first', name: 'Amina Otieno', email: 'admin@example.co.ke', at, method: 'session-authenticated', form: 'typed' }];
    x.sealPrep = prep('<p>' + DOC + '</p>');
    let refused = null; try { await put(x, v); } catch (e) { refused = e; }
    assert.ok(refused && refused.status === 409, 'refused: ' + (refused && refused.message));
    const y = await get('MK-SL4');
    assert.notEqual(y.status, 'Signed'); assert.ok(!y.hash, 'nothing sealed');
  });

  test('(6) an older page that sealed for itself is re-sealed by the server', async () => {
    const at = new Date().toISOString();
    const c = contract('MK-SL5', [
      { id: 'sg-cp', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: true, at },
      { id: 'sg-us', party: 'internal', order: 2, name: 'Amina Otieno', email: 'admin@example.co.ke', signed: false }],
      { signatures: [{ party: 'counterparty', name: 'Grace Njeri', at, method: 'share-link' }] });
    /* planted: the server no longer lets a save say this (Deep Check round 5) */
    await plantContract(h, W.admin, c);
    const x = await get('MK-SL5'); const v = x._v; delete x._v;
    x.signerPlan = x.signerPlan.map(p => ({ ...p, signed: true, at }));
    x.signatures = x.signatures.concat([ourSig(at)]);
    x.execution = { at, by: 'A Bystander', html: '<p>' + DOC + '</p>', textHash: sha('<p>' + DOC + '</p>'), firstParty: 'Highland Corporate Ltd', format: 'text', hashMode: 'text' };
    x.hash = 'computed-in-a-browser'; x.status = 'Signed'; x.sealVersion = 2; x.signatory = 'A Bystander';
    const r = await put(x, v);
    assert.equal(r.sealed, true);
    const y = await get('MK-SL5');
    assert.equal(y.execution.by, 'HaTi'); assert.notEqual(y.hash, 'computed-in-a-browser');
    assert.equal(y.hash, sealHash(y));
    assert.equal(y.signatory, 'Amina Otieno (Director)', 'never the bystander the page named');
  });

  /* B17 (8 Oct 2026): after the counterparty signed, the owner's bell said
     "they cannot answer your changes — their link stopped working". The
     signing link closes the negotiation copy on purpose; once somebody has
     signed that is not a stuck way back. */
  test('(7) after their signature, the closed negotiation link is not a stuck way back (B17)', async () => {
    const c = contract('MK-SL6', [
      { id: 'sg-cp', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
      { id: 'sg-us', party: 'internal', order: 2, name: 'Amina Otieno', email: 'admin@example.co.ke', signed: false }]);
    await put(c, 0);
    await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(),
        docHash: 'h1', purpose: 'negotiate', purposeChosen: 'negotiate',
        contract: { id: 'MK-SL6', name: 'Supply Agreement', counterparty: 'Juno Limited', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [], changes: [] } },
      channel: 'link', purpose: 'negotiate', recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' } } });
    const s = await mint('MK-SL6', 'sg-cp');
    /* an ask of ours filed AFTER the signing link went — the one way a
       negotiation can still look open once signing has started */
    const x0 = await get('MK-SL6'); const v0 = x0._v; delete x0._v;
    x0.changes = [{ id: 'CHG-9', clauseId: 'c2', clauseLabel: '2. Payment', status: 'pending', authorSide: 'owner', createdAt: new Date().toISOString() }];
    await put(x0, v0);
    assert.equal((await theySign(s.token)).status, 200);
    const x = await get('MK-SL6');
    assert.ok(x._reach && x._reach.signing === true, 'the reading says signing has begun: ' + JSON.stringify(x._reach));
    const AG = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'views', 'agents.js'), 'utf8');
    assert.match(AG, /if \(move && move\.why === 'nocopy' && !R\.signing\)\{/, 'and the bell\'s reader stands down on it');
    const line = x.audit.find(a => /Grace Njeri/.test(a.detail || '') && /share link/.test(a.detail || ''));
    assert.equal(line && line.action, 'Signature', 'their first signature is not called a countersignature');
  });
  /* RULE 8 FRESH REVIEW (8 Dec 2026, DoD 3): the keyed v4 copy above must BE the server's — proved on many inputs, not one:
     40 random contracts sealed by this copy (names, end dates, our entity as text or as an object, several signers with
     titles and unusual letters) read intact by the server's own check, and every fifth, one field off, reads broken */
  test('DoD 3: the keyed v4 seal copy IS the server\'s — 40 random contracts sealed by the copy read intact; one field off reads broken', async () => {
    const pick = a => a[crypto.randomInt(a.length)];
    const rnd = () => crypto.randomBytes(3).toString('hex');
    const offs = [c => { c.name += ' (changed)'; }, c => { c.expiry = '2099-01-01'; }, c => { c.party = 'Another Entity AB'; },
      c => { c.signatures[0].title = 'Someone Else'; }, c => { c.value = Number(c.value) + 1; }, c => { c.signatures[0].email = 'x@y.example'; }];
    const ids = [];
    for (let i = 0; i < 40; i++) {
      const id = 'MK-V4EQ' + i;
      const c = { ...fixtureContract(id, pick(['Supply', 'Lease «Kontor»', 'Tjänsteavtal för Söder & Co', 'NDA']) + ' ' + rnd(),
        'Party ' + rnd() + (i % 3 ? '' : ' Ägare & Söner'), FOLDER_A, crypto.randomInt(1, 1e9), 'Signed'),
        expiry: i % 5 ? `20${30 + (i % 9)}-0${1 + (i % 9)}-1${i % 9}` : '', valueType: pick(['fixed', 'annual', 'monthly']),
        party: i % 2 ? 'Highland Corporate Ltd' : { name: 'Highland Corporate Ltd ' + rnd() }, signedAt: '2026-11-01', sealVersion: 4,
        execution: { at: '2026-11-0' + (1 + (i % 8)) + 'T10:00:00.000Z', firstParty: 'Highland Corporate Ltd', textHash: sha('words ' + id) },
        signatures: Array.from({ length: 1 + (i % 3) }, (_, k) => ({ name: 'Signer ' + k + ' ' + rnd(), title: k ? pick(['VD', 'Director', '']) : 'Chef för «juridik»',
          party: k % 2 ? 'counterparty' : 'internal', email: k ? 's' + k + '@ex.example' : '', at: '2026-11-01T10:0' + k + ':00.000Z', method: 'typed', form: 'typed' })) };
      c.hash = sealHash(c);
      const good = i % 5 !== 0;
      if (!good) offs[i % offs.length](c);
      await plantContract(h, null, c); ids.push([id, good]);
    }
    for (const [id, good] of ids) assert.equal((await W.admin.json('/api/contracts/' + id))._sealRecordOk, good, id);
  });
});
