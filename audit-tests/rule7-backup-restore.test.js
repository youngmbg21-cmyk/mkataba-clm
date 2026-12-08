/* SECURITY ROUND 2 — RULE 7 "Save records to the database, never only in memory" (7 Dec 2026).
   The checklist's Fix needed: "Daily automatic backup off the server plus a tested restore." Proof: "A backup is
   restored in a test at least once"; the Fix plan's: "a test restores last night's copy into a new server and finds a
   known contract". The evidence also named what lived only in memory: the rate-limit counters and the two-step
   sign-in tickets.

   What is proved here:
   - HaTi backs itself up ON ITS OWN SCHEDULE (no request), into its backups folder, and keeps the newest N;
   - when the host gives an S3-compatible store (HATI_BACKUP_S3_*), each backup is also PUT off the server, signed
     with AWS Signature V4 — checked here by a verifier that is itself checked against AWS's published examples;
   - a failed off-server copy is SAID (the backups list carries the error), never silent;
   - scripts/restore-backup.js puts a backup (the local file, or the off-server .gz) into a fresh data folder and a new
     server started on it finds the known contract; it refuses a file that is not a HaTi database;
   - the sign-in guess counter and a two-step ticket survive a restart (they live in the database now). */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const RESTORE = path.join(ROOT, 'scripts', 'restore-backup.js');
const ADMIN = { email: 'admin@example.co.ke', password: 'adminpassword1' };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r7-'));
const waitFor = async (fn, ms = 15000, what = 'condition') => {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error('timed out waiting for ' + what); await new Promise(r => setTimeout(r, 100)); }
};
/* a stop that keeps the data folder (the helper's stop() deletes it); safe to call twice */
const kill = async h => { if (h._killed) return; h._killed = true;
  if (h.proc.exitCode == null && h.proc.signalCode == null) { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); }
  await h.ai.stop(); };
const backupFiles = dir => { try { return fs.readdirSync(dir).filter(f => /^hati-.*\.db$/.test(f)).sort(); } catch (_) { return []; } };
const restore = (file, dataDir) => spawnSync(process.execPath, [RESTORE, file, dataDir], { encoding: 'utf8' });
const readName = async (dataDir, id) => {
  const h = await H.startHati({ HATI_DATA: dataDir });
  try {
    const c = h.client('restored');
    await c.json('/api/login', { method: 'POST', body: ADMIN });
    return (await c.json('/api/contracts/' + id)).name;
  } finally { await h.stop(); }
};
/* A world with a KNOWN contract (MK-A2 renamed), stopped, its data folder kept. */
const seededFolder = async () => {
  const dir = tmp();
  const h = await H.startHati({ HATI_DATA: dir });
  try {
    const W = await H.seedWorkspace(h, { approvalRules: [] });
    const full = await W.admin.json('/api/contracts/MK-A2'); const v = full._v; delete full._v;
    full.name = 'Known contract for the restore drill';
    await W.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v } });
  } finally { await kill(h); }
  return dir;
};

/* ---- AWS Signature V4, verified independently of the server, and checked against AWS's own published examples ---- */
const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
function sigV4({ method, pathname, query = '', headers, signed, payloadHash, amzDate, region, secret }) {
  const canon = [method, pathname, query, signed.map(n => n + ':' + String(headers[n]).trim() + '\n').join(''), signed.join(';'), payloadHash].join('\n');
  const day = amzDate.slice(0, 8);
  const sts = ['AWS4-HMAC-SHA256', amzDate, `${day}/${region}/s3/aws4_request`, sha256(canon)].join('\n');
  return crypto.createHmac('sha256', hmac(hmac(hmac(hmac('AWS4' + secret, day), region), 's3'), 'aws4_request')).update(sts).digest('hex');
}
test("the test's own SigV4 verifier gives AWS's published signatures (GET Object and PUT Object examples)", () => {
  const secret = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', amzDate = '20130524T000000Z', host = 'examplebucket.s3.amazonaws.com';
  const e = sha256('');
  assert.equal(sigV4({ method: 'GET', pathname: '/test.txt', headers: { host, range: 'bytes=0-9', 'x-amz-content-sha256': e, 'x-amz-date': amzDate },
    signed: ['host', 'range', 'x-amz-content-sha256', 'x-amz-date'], payloadHash: e, amzDate, region: 'us-east-1', secret }),
  'f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
  const p = sha256('Welcome to Amazon S3.');
  assert.equal(sigV4({ method: 'PUT', pathname: '/test%24file.text', headers: { date: 'Fri, 24 May 2013 00:00:00 GMT', host, 'x-amz-content-sha256': p, 'x-amz-date': amzDate, 'x-amz-storage-class': 'REDUCED_REDUNDANCY' },
    signed: ['date', 'host', 'x-amz-content-sha256', 'x-amz-date', 'x-amz-storage-class'], payloadHash: p, amzDate, region: 'us-east-1', secret }),
  '98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd');
});

/* A stand-in S3-compatible store on this machine: it checks every PUT's signature with the verifier above and keeps the
   bytes — the "off the server" copy the restore drill then uses. `fail` makes it answer 500 (a store that is down). */
function fakeStore({ key = 'AKIDTESTBACKUP', secret = 'test-secret-not-real-0123456789', fail = false } = {}) {
  const got = [];
  const srv = http.createServer((req, res) => {
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (fail) { res.statusCode = 500; return res.end('<Error><Code>InternalError</Code></Error>'); }
      const auth = String(req.headers.authorization || '');
      const m = /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/([^/]+)\/s3\/aws4_request, SignedHeaders=([^,]+), Signature=([0-9a-f]{64})$/.exec(auth);
      const ok = !!m && m[1] === key && req.headers['x-amz-content-sha256'] === sha256(body)
        && sigV4({ method: req.method, pathname: req.url.split('?')[0], query: req.url.split('?')[1] || '', headers: req.headers, signed: m[4].split(';'),
          payloadHash: req.headers['x-amz-content-sha256'], amzDate: req.headers['x-amz-date'], region: m[3], secret }) === m[5];
      got.push({ method: req.method, url: req.url, ok, body, region: m && m[3] });
      res.statusCode = ok ? 200 : 403; res.end();
    });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ got, key, secret, base: 'http://127.0.0.1:' + srv.address().port, close: () => new Promise(x => srv.close(x)) })));
}

describe('Rule 7 — a daily backup off the server, and a restore that is tested', () => {
  test('ON ITS OWN SCHEDULE: started on a folder with no recent backup, HaTi writes one by itself (no request), and lists it', async () => {
    const dir = await seededFolder();
    const h = await H.startHati({ HATI_DATA: dir, HATI_BACKUP_FIRST_MS: '200' });
    try {
      const bdir = path.join(dir, 'backups');
      const files = await waitFor(() => backupFiles(bdir).length && backupFiles(bdir), 20000, 'a scheduled backup');
      const d = new sqlite.DatabaseSync(path.join(bdir, files[0]), { readOnly: true });
      try { assert.equal(JSON.parse(d.prepare("SELECT json FROM contracts WHERE id='MK-A2'").get().json).name, 'Known contract for the restore drill'); }
      finally { d.close(); }
      const c = h.client('a'); await c.json('/api/login', { method: 'POST', body: ADMIN });
      const list = await c.json('/api/backups');
      assert.ok(list.backups.some(b => b.file === files[0] && b.reason === 'schedule' && b.bytes > 0 && /^[0-9a-f]{64}$/.test(b.sha256)), JSON.stringify(list));
      assert.equal(list.everyHours, 24);
      assert.equal(list.offsite, null, 'no off-server store was configured, and the list must say so');
    } finally { await h.stop(); }
  });

  test('RESTORE DRILL: last backup → restore script → a new server on a fresh folder finds the known contract', async () => {
    const dir = await seededFolder();
    const h = await H.startHati({ HATI_DATA: dir });
    let file;
    try {
      const c = h.client('a'); await c.json('/api/login', { method: 'POST', body: ADMIN });
      const r = await c.json('/api/backups', { method: 'POST' });
      file = path.join(dir, 'backups', r.backup.file);
      assert.ok(fs.existsSync(file));
      /* the backup is a copy, not a link: a change after it is not in it */
      const full = await c.json('/api/contracts/MK-A2'); const v = full._v; delete full._v;
      full.name = 'Changed after the backup';
      await c.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v } });
      fs.copyFileSync(file, file + '.keep');
      fs.copyFileSync(file + '.manifest.json', file + '.keep.manifest.json');   /* its manifest goes with it (Rule 8 D13) */
    } finally { await h.stop(); }
    const fresh = tmp();
    const out = restore(file + '.keep', fresh);
    assert.equal(out.status, 0, out.stdout + out.stderr);
    assert.equal(await readName(fresh, 'MK-A2'), 'Known contract for the restore drill');
  });

  test('OFF THE SERVER: each backup is PUT, signed, to the S3-compatible store the host names; that copy restores into a new server', async () => {
    const store = await fakeStore();
    const dir = await seededFolder();
    const h = await H.startHati({ HATI_DATA: dir, HATI_BACKUP_S3_ENDPOINT: store.base, HATI_BACKUP_S3_BUCKET: 'hati-backups',
      HATI_BACKUP_S3_REGION: 'eu-north-1', HATI_BACKUP_S3_ACCESS_KEY_ID: store.key, HATI_BACKUP_S3_SECRET_ACCESS_KEY: store.secret,
      HATI_BACKUP_S3_PREFIX: 'company-a/' });
    let copy;
    try {
      const c = h.client('a'); await c.json('/api/login', { method: 'POST', body: ADMIN });
      const r = await c.json('/api/backups', { method: 'POST' });
      assert.equal(r.backup.offsite, 'sent', JSON.stringify(r));
      const put = store.got.find(g => g.method === 'PUT');
      assert.ok(put, 'nothing reached the store');
      assert.equal(put.ok, true, 'the store refused the signature');
      assert.equal(put.region, 'eu-north-1');
      assert.match(put.url, /^\/hati-backups\/company-a\/hati-[^/]+\.db\.gz$/);
      const list = await c.json('/api/backups');
      assert.equal(list.offsite, 'hati-backups');
      copy = path.join(tmp(), 'offsite.db.gz'); fs.writeFileSync(copy, put.body);
      /* the manifest travels beside it in the store (Rule 8 D13), and is fetched beside it */
      const mput = store.got.find(g => g.method === 'PUT' && /\.manifest\.json$/.test(g.url));
      assert.ok(mput && mput.ok, 'the manifest reached the store, signed');
      fs.writeFileSync(copy.replace(/\.gz$/, '') + '.manifest.json', mput.body);
      assert.ok(zlib.gunzipSync(put.body).subarray(0, 16).toString('latin1').startsWith('SQLite format 3'));
      /* the secret never leaves in the list */
      assert.equal(JSON.stringify(list).includes(store.secret), false);
    } finally { await h.stop(); await store.close(); }
    const fresh = tmp();
    const out = restore(copy, fresh);
    assert.equal(out.status, 0, out.stdout + out.stderr);
    assert.equal(await readName(fresh, 'MK-A2'), 'Known contract for the restore drill');
  });

  test('A FAILED OFF-SERVER COPY IS SAID: the store answers 500 — the local backup is kept and the list carries the failure', async () => {
    const store = await fakeStore({ fail: true });
    const h = await H.startHati({ HATI_BACKUP_S3_ENDPOINT: store.base, HATI_BACKUP_S3_BUCKET: 'b', HATI_BACKUP_S3_ACCESS_KEY_ID: store.key,
      HATI_BACKUP_S3_SECRET_ACCESS_KEY: store.secret });
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const r = await W.admin.json('/api/backups', { method: 'POST' });
      assert.equal(r.backup.offsite, 'failed');
      assert.match(r.backup.offsiteError, /500/);
      assert.ok(fs.existsSync(path.join(h.dataDir, 'backups', r.backup.file)));
      const list = await W.admin.json('/api/backups');
      assert.equal(list.backups[0].offsite, 'failed');
    } finally { await h.stop(); await store.close(); }
  });

  test('KEEPS THE NEWEST N: HATI_BACKUP_KEEP=2 and three backups leave the newest two', async () => {
    const h = await H.startHati({ HATI_BACKUP_KEEP: '2' });
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const made = [];
      for (let i = 0; i < 3; i++) { made.push((await W.admin.json('/api/backups', { method: 'POST' })).backup.file); await new Promise(r => setTimeout(r, 20)); }
      assert.deepEqual(backupFiles(path.join(h.dataDir, 'backups')), made.slice(1).sort());
    } finally { await h.stop(); }
  });

  test('ANOTHER ROLE / NO SIGN-IN: only an admin lists or makes backups (member 403, signed out 401)', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      assert.equal((await W.unrestricted.raw('/api/backups')).status, 403);
      assert.equal((await W.unrestricted.raw('/api/backups', { method: 'POST' })).status, 403);
      assert.equal((await h.client('anon').raw('/api/backups')).status, 401);
      assert.equal((await h.client('anon').raw('/api/backups', { method: 'POST' })).status, 401);
      assert.equal(backupFiles(path.join(h.dataDir, 'backups')).length, 0);
    } finally { await h.stop(); }
  });

  test('ODD VALUES: the restore script refuses a file that is not a HaTi database, a missing file, and no arguments — and touches nothing', () => {
    const fresh = tmp();
    const junk = path.join(fresh, 'junk.db'); fs.writeFileSync(junk, 'not a database at all');
    const other = path.join(fresh, 'other.db'); const d = new sqlite.DatabaseSync(other); d.exec('CREATE TABLE t (x)'); d.close();
    const target = tmp();
    for (const args of [[junk, target], [other, target], [path.join(fresh, 'nope.db'), target], []]) {
      const r = spawnSync(process.execPath, [RESTORE, ...args], { encoding: 'utf8' });
      assert.notEqual(r.status, 0, 'accepted ' + JSON.stringify(args));
      assert.equal(fs.existsSync(path.join(target, 'hati.db')), false);
    }
  });

  test('RESTORE KEEPS WHAT WAS THERE: restoring over a data folder moves the old database aside, never deletes it', async () => {
    const dir = await seededFolder();
    const h = await H.startHati({ HATI_DATA: dir });
    let file;
    try {
      const c = h.client('a'); await c.json('/api/login', { method: 'POST', body: ADMIN });
      file = path.join(dir, 'backups', (await c.json('/api/backups', { method: 'POST' })).backup.file);
    } finally { await kill(h); }
    const r = restore(file, dir);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(fs.readdirSync(dir).some(f => /^hati\.db\.before-restore-/.test(f)), fs.readdirSync(dir).join(', '));
  });
});

describe('Rule 7 — what lived only in memory now lives in the database', () => {
  test('the sign-in guess counter survives a restart: ten wrong guesses, restart, the eleventh is still refused 429', async () => {
    const dir = tmp();
    const h1 = await H.startHati({ HATI_DATA: dir });
    try {
      await H.seedWorkspace(h1, { approvalRules: [] });
      const g = h1.client('guesser');
      for (let i = 0; i < 10; i++) await g.raw('/api/login', { method: 'POST', body: { email: ADMIN.email, password: 'wrong-' + i } });
      assert.equal((await g.raw('/api/login', { method: 'POST', body: { email: ADMIN.email, password: 'wrong-x' } })).status, 429);
    } finally { await kill(h1); }
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const r = await h2.client('guesser2').raw('/api/login', { method: 'POST', body: { email: ADMIN.email, password: 'wrong-after-restart' } });
      assert.equal(r.status, 429, 'a restart wiped the guess counter');
    } finally { await h2.stop(); }
  });

  test('a two-step ticket survives a restart, is kept only as a fingerprint, and is single-use', async () => {
    const dir = tmp();
    const h1 = await H.startHati({ HATI_DATA: dir });
    let login, secret, now;
    try {
    const W = await H.seedWorkspace(h1, { approvalRules: [] });
    const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const totp = (secret, step) => {
      let bits = 0, val = 0; const out = [];
      for (const ch of secret) { val = (val << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
      const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
      const hm = crypto.createHmac('sha1', Buffer.from(out)).update(msg).digest(); const o = hm[hm.length - 1] & 0xf;
      return String((((hm[o] & 0x7f) << 24) | (hm[o + 1] << 16) | (hm[o + 2] << 8) | hm[o + 3]) % 1e6).padStart(6, '0');
    };
    now = () => totp(secret, Math.floor(Date.now() / 30000));
    ({ secret } = await W.admin.json('/api/me/totp/start', { method: 'POST' }));
    await W.admin.json('/api/me/totp/verify', { method: 'POST', body: { code: now() } });
    login = await h1.client('two').json('/api/login', { method: 'POST', body: ADMIN });
    assert.equal(login.twoStep, true);
    const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db'), { readOnly: true });
    try {
      const all = JSON.stringify(d.prepare('SELECT * FROM totp_tickets').all());
      assert.ok(all.length > 2, 'no ticket row in the database');
      assert.equal(all.includes(login.ticket), false, 'the raw ticket is stored');
    } finally { d.close(); }
    } finally { await kill(h1); }
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const c = h2.client('two-b');
      const ok = await c.raw('/api/login/totp', { method: 'POST', body: { ticket: login.ticket, code: now() } });
      assert.equal(ok.status, 200, 'the ticket did not survive the restart: ' + ok.text);
      const again = await h2.client('two-c').raw('/api/login/totp', { method: 'POST', body: { ticket: login.ticket, code: now() } });
      assert.equal(again.status, 401, 'a spent ticket was taken twice');
    } finally { await h2.stop(); }
  });
});
