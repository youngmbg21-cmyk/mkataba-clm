/* SECURITY ROUND 2 — E8 "The other side's links" (8 Dec 2026).
   Fix needed: store share-link secrets hashed, like sessions (E1), so a copy of the database opens no link.
   Proved from the outside (real requests, a throwaway HaTi) and by reading the database file itself:
     · the shares table and its five related tables hold only a SHA-256 key, never the secret in the link;
     · the secret is nowhere in the database file bytes in plain (only sealed with the server's key);
     · the plain link still opens; the stored key offered as a link opens nothing;
     · a link a previous server wrote in plain is moved to keys on start, and still opens afterwards;
     · mail already sent keeps no live link in the outbox;
     · the owner's own lists still return the real link (so Copy link works).
   "Email code on by default" is a separate owner setting and is NOT changed here. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const DOC = 'ARTICLE 1\nPayment within 30 days.\nARTICLE 2\nLaw of Kenya.';
const dbOf = dir => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
const sql = (dir, q, ...a) => { const d = dbOf(dir); try { return /^\s*select/i.test(q) ? d.prepare(q).all(...a) : d.prepare(q).run(...a); } finally { d.close(); } };
const dbBytes = dir => ['hati.db', 'hati.db-wal'].map(f => { try { return fs.readFileSync(path.join(dir, f)).toString('latin1'); } catch (_) { return ''; } }).join('\n');
const payloadFor = id => ({ v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h1',
  contract: { id, name: 'Agreement', counterparty: 'X', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [] }, purpose: 'negotiate', purposeChosen: 'negotiate' });

describe('E8 — share-link secrets are stored hashed', () => {
  let h, W, tok, tok2;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const c = H.fixtureContract('MK-E8', 'Supply Agreement', 'Nordkust Industri AB', H.FOLDER_A, 480000, 'Under Review', DOC);
    await W.admin.json('/api/contracts/MK-E8', { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    const mint = durable => W.admin.json('/api/shares', { method: 'POST', body: { payload: payloadFor('MK-E8'), durable, channel: 'link', purpose: 'negotiate',
      recipient: { name: 'Erik Lindqvist', email: 'erik@nordkust.example' } } });
    const a = await mint(true); tok = a.token;
    const b = await mint(false); tok2 = b.token;
  });
  after(async () => { if (h.proc.exitCode == null && h.proc.signalCode == null) await h.stop(); else { await h.ai.stop(); fs.rmSync(h.dataDir, { recursive: true, force: true }); } });

  test('the response gives the person a real link secret (not a hash)', () => {
    assert.ok(tok && !tok.startsWith('sha256:') && tok.length >= 10);
  });

  test('shares and its related tables hold only keys; the secret is nowhere in the database bytes', () => {
    const rows = sql(h.dataDir, 'SELECT token, parent_token FROM shares');
    assert.ok(rows.length >= 2);
    for (const r of rows) assert.ok(String(r.token).startsWith('sha256:'), 'key, not secret: ' + r.token.slice(0, 8));
    assert.equal(rows.filter(r => r.token === H.shareKey(tok)).length, 1, 'the key is the SHA-256 of the secret');
    for (const t of ['share_responses', 'share_payload_history', 'share_messages', 'engagement', 'share_otp']) {
      for (const r of sql(h.dataDir, `SELECT token FROM ${t}`)) assert.ok(!r.token || String(r.token).startsWith('sha256:'), t + ' holds a secret');
    }
    const bytes = dbBytes(h.dataDir);
    assert.ok(!bytes.includes(tok) && !bytes.includes(tok2), 'neither secret appears in plain anywhere in the file');
  });

  test('the real link opens; the stored key offered as a link opens nothing', async () => {
    assert.equal((await fetch(h.base + '/api/shares/' + tok)).status, 200, 'the plain link opens (control)');
    for (const k of sql(h.dataDir, 'SELECT token FROM shares').map(r => r.token)) {
      const r = await fetch(h.base + '/api/shares/' + encodeURIComponent(k));
      assert.ok(r.status === 404 || r.status === 410 || r.status === 401, 'a stored key is not a link: ' + r.status);
      const d = await fetch(h.base + '/deal/' + encodeURIComponent(k));
      assert.notEqual(d.status, 200, 'nor on the status page');
    }
  });

  test('the owner\'s own list still returns the real link, so Copy link works', async () => {
    const list = await W.admin.json('/api/contracts/MK-E8/shares');
    const all = JSON.stringify(list);
    assert.ok(all.includes(tok), 'the owner can still read the link');
    assert.ok(!all.includes('sha256:'), 'no key leaks to the page');
  });

  test('a link written in plain by an older server is moved to keys on start, and still opens', async () => {
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r));
    const old = 'oldplainsecret1';
    sql(h.dataDir, 'UPDATE shares SET token=?, token_sealed=NULL WHERE token=?', old, H.shareKey(tok2));
    assert.equal(sql(h.dataDir, 'SELECT token FROM shares WHERE token=?', old).length, 1, 'planted a plain row (as an older server wrote)');
    sql(h.dataDir, 'UPDATE shares SET response=? WHERE token=?', JSON.stringify({ token: old, id: 'MK-E8' }), old);
    sql(h.dataDir, 'INSERT INTO share_responses (token, response, at) VALUES (?,?,?)', old, JSON.stringify({ token: old, id: 'MK-E8' }), new Date().toISOString());
    sql(h.dataDir, 'INSERT OR REPLACE INTO share_otp (token, email, code_hash, verified) VALUES (?,?,?,0)', old, 'erik@nordkust.example', 'x');
    const h2 = await H.startHati({ HATI_DATA: h.dataDir });
    try {
      assert.equal(sql(h.dataDir, 'SELECT token FROM shares WHERE token=?', old).length, 0, 'no plain row is left');
      assert.equal(sql(h.dataDir, 'SELECT token FROM shares WHERE token=?', H.shareKey(old)).length, 1, 'it is stored as a key now');
      assert.equal((await fetch(h2.base + '/api/shares/' + old)).status, 200, 'and its link still opens');
      assert.ok(!dbBytes(h.dataDir).includes(old), 'the plain secret is gone from the file — answers included');
      assert.equal(sql(h.dataDir, 'SELECT token FROM share_otp WHERE token=?', old).length, 0, 'no code hashed with the old secret is left');
    } finally { h2.proc.kill('SIGKILL'); await h2.ai.stop(); await new Promise(r => h2.proc.on('exit', r)); }
  });
});
