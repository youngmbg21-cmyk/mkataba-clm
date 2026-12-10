/* RULES 14 AND 15 (security round 2, 7 Dec 2026).
   Rule 14 — answer webhooks fast, do the heavy work later: an incoming email (the Mailroom) is CHECKED, SAVED to a
   stored queue and ANSWERED within a second; the filing runs from that queue with retries, and a job that keeps failing
   lands on a list an admin can see and try again. Nothing is lost when processing fails part-way or the server restarts
   with work waiting. Outgoing webhooks are retried the same way and listed when they give up.
   Rule 15 — keep heavy work off the main line: the whole-workspace export and the Mailroom's decoding run beside the
   request line (a worker thread), so a load of big emails and exports does not hold other people's requests: sign-in
   is still answered within a bound while they run.
   Every test here was RED at the parent (no queue, no job list, the work done inside the request). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const KEY = 'rule14-15-mailroom-key-000000000001';
/* a PDF of about `n` bytes whose body does not compress (random), so decoding, hashing and zipping are real work.
   No "/" in the random part: every file door now reads a PDF's bytes for script (E12, fileSniff: "/JS", "/Launch" …),
   and a few megabytes of random bytes spell "/JS" by chance often enough to be refused — rightly — as a PDF that runs
   script. The bytes stay random (and incompressible) in every other way. */
const pdfOf = n => { const r = crypto.randomBytes(Math.max(0, n - 9)); for (let i = 0; i < r.length; i++) if (r[i] === 0x2F) r[i] = 0x2E;
  return Buffer.concat([Buffer.from('%PDF-1.4\n'), r]).toString('base64'); };
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
/* the clock starts when the email is sent: turning it into text first is the sender's own work, not HaTi's */
const post = async (base, body) => {
  const text0 = typeof body === 'string' ? body : JSON.stringify(body);
  const t0 = Date.now();
  const res = await fetch(base + '/api/mailroom', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hati-mailroom-key': KEY }, body: text0 });
  const ms = Date.now() - t0;
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, json, text, ms };
};
const until = async (fn, ms = 20000, step = 100) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, step)); } };
const filedBySubject = (dir, subject) => withDb(dir, d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
  .filter(c => ((c.migration || {}).mailroom || {}).subject === subject));
const hasJobs = dir => withDb(dir, d => !!d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='jobs'").get());

describe('Rule 14 — the Mailroom saves first, answers fast, and files from a stored queue', () => {
  let h, W;
  /* a short first retry, so a test sees retries happen in seconds; the same knob a host may set (default 2 s) */
  before(async () => {
    h = await H.startHati({ HATI_JOB_RETRY_MS: '200' }); W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    assert.equal(r.status, 200);
  });
  after(async () => { await h.stop(); });

  test('an email with ten large attachments (about 30 MB) is answered in under one second, and every file is then filed', async () => {
    const atts = Array.from({ length: 10 }, (_, i) => ({ filename: `big-${i}.pdf`, content: pdfOf(2.3 * 1024 * 1024) }));
    const r = await post(h.base, { from: 'clerk@supplier.example', subject: 'ten large', messageId: '<ten-large@supplier.example>', attachments: atts });
    assert.ok(r.status === 200 || r.status === 202, 'answered: ' + r.status + ' ' + r.text.slice(0, 160));
    assert.ok(r.ms < 1000, `the sender waited ${r.ms} ms — well over what a sender allows before it sends again`);
    assert.ok(r.json && r.json.job, 'the answer names the stored job the email was saved as: ' + r.text.slice(0, 200));
    const n = await until(() => filedBySubject(h.dataDir, 'ten large').length === 10, 30000);
    assert.ok(n, 'all ten documents were filed from the queue: ' + filedBySubject(h.dataDir, 'ten large').length);
  });

  test('the email is SAVED to the stored queue (sealed, never the plain document) and the job says what it filed', async () => {
    const r = await post(h.base, { from: 'a@b.example', subject: 'saved first', messageId: '<saved-first@b.example>',
      attachments: [{ filename: 'one.pdf', content: pdfOf(4000) }] });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    assert.equal(r.json.filed, 1, 'a small email is still answered with what was filed');
    assert.ok(hasJobs(h.dataDir), 'there is a stored queue (a jobs table)');
    const job = withDb(h.dataDir, d => d.prepare('SELECT * FROM jobs WHERE id=?').get(r.json.job));
    assert.ok(job, 'the job the answer names is stored');
    assert.equal(job.kind, 'mailroom'); assert.equal(job.status, 'done');
    assert.deepEqual(JSON.parse(job.result).ids, r.json.ids, 'the job keeps what it filed');
  });

  test('ATTACK (processing fails part-way): nothing half-filed, it is retried, then listed for an admin, and Try again files it once', async () => {
    /* a real failure of the database while the second document is written (the disk refusing, say) — from outside the app */
    withDb(h.dataDir, d => d.exec(`CREATE TRIGGER t_boom BEFORE INSERT ON contracts WHEN NEW.json LIKE '%"name":"boom"%'
      BEGIN SELECT RAISE(ABORT, 'disk trouble'); END`));
    const r = await post(h.base, { from: 'a@b.example', subject: 'half way', messageId: '<half-way@b.example>',
      attachments: [{ filename: 'first.pdf', content: pdfOf(3000) }, { filename: 'boom.pdf', content: pdfOf(3000) }] });
    assert.ok(r.status === 202 || r.status === 200, 'the sender is answered, not given an error to resend on: ' + r.status + ' ' + r.text.slice(0, 160));
    assert.ok(r.json && r.json.job, 'and told it was kept: ' + r.text.slice(0, 160));
    const failed = await until(async () => {
      const l = await W.admin.json('/api/jobs?status=failed');
      return (l.jobs || []).find(j => j.id === r.json.job);
    }, 20000);
    assert.ok(failed, 'after its retries the job is on the failed list');
    assert.ok(failed.tries >= 2, 'it was tried more than once: ' + failed.tries);
    assert.ok(!/disk trouble|SQLITE|RAISE/i.test(JSON.stringify(failed)), 'the list says a plain sentence, never the database\'s words (Rule 9)');
    assert.equal(filedBySubject(h.dataDir, 'half way').length, 0, 'nothing half-filed: the first document is not filed without the second');
    /* only an admin sees the list or presses Try again */
    assert.equal((await W.unrestricted.raw('/api/jobs?status=failed')).status, 403);
    assert.equal((await W.unrestricted.raw('/api/jobs/' + r.json.job + '/retry', { method: 'POST', body: {} })).status, 403);
    assert.equal((await h.client('anon').raw('/api/jobs?status=failed')).status, 401);
    withDb(h.dataDir, d => d.exec('DROP TRIGGER t_boom'));
    const again = await W.admin.raw('/api/jobs/' + r.json.job + '/retry', { method: 'POST', body: {} });
    assert.equal(again.status, 200, again.text);
    assert.ok(await until(() => filedBySubject(h.dataDir, 'half way').length === 2), 'Try again filed both documents');
    await W.admin.raw('/api/jobs/' + r.json.job + '/retry', { method: 'POST', body: {} });
    await new Promise(res => setTimeout(res, 800));
    assert.equal(filedBySubject(h.dataDir, 'half way').length, 2, 'a second Try again files nothing twice');
  });

  test('ATTACK (odd values): Try again on a job that does not exist is 404; the list refuses nothing odd', async () => {
    assert.equal((await W.admin.raw('/api/jobs/nope/retry', { method: 'POST', body: {} })).status, 404);
    assert.equal((await W.admin.raw('/api/jobs?status=%27;DROP')).status, 200);
  });

  test('a body that is not JSON is refused in words and kept on the failed list, never thrown away silently', async () => {
    const res = await fetch(h.base + '/api/mailroom', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hati-mailroom-key': KEY }, body: '{"from": "x", "attachments": [' });
    assert.equal(res.status, 400);
    const j = await res.json();
    assert.ok(j.job, 'it names the job it was kept as');
    const l = await W.admin.json('/api/jobs?status=failed');
    assert.ok((l.jobs || []).some(x => x.id === j.job), 'listed');
  });

  test('a webhook delivery that fails is retried, then listed as failed (never retried for ever)', async () => {
    const hook = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://hati-no-such-host.invalid/hook', events: ['intake.requested'] } });
    assert.ok(hook.webhook, JSON.stringify(hook));
    await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'R14 hook', need: 'A request so the hook fires.' } });
    const failed = await until(async () => {
      const l = await W.admin.json('/api/jobs?status=failed');
      return (l.jobs || []).find(j => j.kind === 'webhook');
    }, 30000);
    assert.ok(failed, 'the delivery that kept failing is on the failed list');
    assert.ok(failed.tries >= 2, 'after more than one try: ' + failed.tries);
    const w = (await W.admin.json('/api/webhooks')).webhooks.find(x => x.id === hook.webhook.id);
    assert.equal(w.lastOk, false);
    assert.equal(w.fails, 1, 'one delivery given up counts once towards switching the address off, not once per try');
  });
});

describe('Rule 14 — ATTACK (restart with queued work): nothing waiting is lost when the server stops', () => {
  test('a job left waiting (and one left half-run) by a stopped server is filed, once, when it starts again', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r14-'));
    let h1 = await H.startHati({ HATI_DATA: dir, HATI_JOB_RETRY_MS: '60000' }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      withDb(dir, d => d.exec(`CREATE TRIGGER t_hold BEFORE INSERT ON contracts WHEN NEW.json LIKE '%restart-%'
        BEGIN SELECT RAISE(ABORT, 'disk trouble'); END`));
      const a = await post(h1.base, { from: 'a@b.example', subject: 'restart-a', messageId: '<restart-a@b.example>', attachments: [{ filename: 'a.pdf', content: pdfOf(3000) }] });
      const b = await post(h1.base, { from: 'a@b.example', subject: 'restart-b', messageId: '<restart-b@b.example>', attachments: [{ filename: 'b.pdf', content: pdfOf(3000) }] });
      assert.ok(a.json && a.json.job && b.json && b.json.job, 'both were kept: ' + a.text.slice(0, 120) + ' / ' + b.text.slice(0, 120));
      h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
      const was = h1; h1 = null; try { fs.rmSync(was.dataDir, { recursive: true, force: true }); } catch (_) {}
      /* the disk is fine again; one job is left as a crash mid-run leaves it */
      withDb(dir, d => { d.exec('DROP TRIGGER t_hold'); d.prepare("UPDATE jobs SET status='running' WHERE id=?").run(b.json.job); });
      assert.equal(filedBySubject(dir, 'restart-a').length + filedBySubject(dir, 'restart-b').length, 0, 'nothing filed before the restart');
      h2 = await H.startHati({ HATI_DATA: dir });
      assert.ok(await until(() => filedBySubject(dir, 'restart-a').length === 1 && filedBySubject(dir, 'restart-b').length === 1, 20000),
        'both emails were filed after the restart: ' + filedBySubject(dir, 'restart-a').length + '/' + filedBySubject(dir, 'restart-b').length);
      await new Promise(r => setTimeout(r, 600));
      assert.equal(filedBySubject(dir, 'restart-a').length + filedBySubject(dir, 'restart-b').length, 2, 'each once');
    } finally {
      if (h1) await h1.stop(); if (h2) await h2.stop();
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
    }
  });
});

describe('Rule 15 — a load of big emails and exports does not hold other people\'s requests', () => {
  let h, W;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    /* forty MB of documents that do not compress, so the export has real work to do */
    for (let i = 0; i < 4; i++) {
      const r = await W.admin.raw('/api/files', { method: 'POST', body: { name: `load-${i}.pdf`, mime: 'application/pdf',
        dataUrl: 'data:application/pdf;base64,' + pdfOf(7 * 1024 * 1024) } });
      assert.equal(r.status, 200);
    }
  });
  after(async () => { await h.stop(); });

  test('LOAD: six big emails and three workspace exports at once — sign-in is still answered within 750 ms every time', async () => {
    const signIn = async () => { const t0 = Date.now();
      const r = await fetch(h.base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: h.base },
        body: JSON.stringify({ email: 'admin@example.co.ke', password: 'adminpassword1' }) });
      await r.text(); return { status: r.status, ms: Date.now() - t0 }; };
    const base = (await signIn()).ms;   // the quiet time, for the message
    /* the emails are made BEFORE the clock starts: making 180 MB of them in this test process would hold the probe
       here, not on the server */
    const bodies = Array.from({ length: 6 }, (_, i) => JSON.stringify({ from: 'a@b.example', subject: 'load ' + i, messageId: `<load-${i}@b.example>`,
      attachments: Array.from({ length: 10 }, (_, k) => ({ filename: `l${i}-${k}.pdf`, content: pdfOf(2.3 * 1024 * 1024) })) }));
    /* THE OTHER PERSON signs in from their own process, so what is measured is the server's line, not this test's own
       work of sending 180 MB and reading 120 MB of exports */
    const probes = [];
    const child = require('node:child_process').spawn(process.execPath, ['-e', `
      const base = process.argv[1]; let busy = true;
      process.stdin.on('data', () => { busy = false; }); process.stdin.resume();
      (async () => { while (busy) { const t0 = Date.now();
        const r = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base },
          body: JSON.stringify({ email: 'admin@example.co.ke', password: 'adminpassword1' }) });
        await r.text(); console.log(JSON.stringify({ status: r.status, ms: Date.now() - t0 }));
        await new Promise(res => setTimeout(res, 40)); } process.exit(0); })();`, h.base], { stdio: ['pipe', 'pipe', 'inherit'] });
    let outBuf = '';
    child.stdout.on('data', d => { outBuf += d; let i; while ((i = outBuf.indexOf('\n')) >= 0) { probes.push(JSON.parse(outBuf.slice(0, i))); outBuf = outBuf.slice(i + 1); } });
    const prober = new Promise(r => child.on('exit', r));
    await until(() => probes.length >= 1, 10000, 20);   // they are signing in before the load starts
    const heavy = [];
    for (const body of bodies) heavy.push(fetch(h.base + '/api/mailroom', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hati-mailroom-key': KEY }, body }).then(async r => { await r.text(); return { status: r.status }; }));
    for (let i = 0; i < 3; i++) heavy.push(fetch(h.base + '/api/export/workspace.zip', { headers: { Cookie: W.admin.cookie } })
      .then(async r => ({ status: r.status, bytes: (await r.arrayBuffer()).byteLength })));
    const done = await Promise.all(heavy);
    /* and keep probing while the queue files what the emails brought */
    await until(() => filedBySubject(h.dataDir, 'load 5').length === 10, 60000);
    child.stdin.end('stop\n'); await prober;
    for (const e of done.slice(6)) { assert.equal(e.status, 200); assert.ok(e.bytes > 28 * 1024 * 1024, 'a whole export: ' + e.bytes); }
    for (const m of done.slice(0, 6)) assert.ok(m.status === 200 || m.status === 202, 'email answered: ' + m.status);
    assert.ok(probes.length >= 5, 'the probe ran throughout: ' + probes.length);
    assert.ok(probes.every(p => p.status === 200), 'every sign-in succeeded');
    const worst = Math.max(...probes.map(p => p.ms));
    assert.ok(worst < 750, `a sign-in waited ${worst} ms behind the heavy work (quiet: ${base} ms; ${probes.length} probes: ${probes.map(p => p.ms).join(',')})`);
  });

  test('the export still holds every file whole (the work moved, the answer did not change)', async () => {
    const res = await fetch(h.base + '/api/export/workspace.zip', { headers: { Cookie: W.admin.cookie } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/zip');
    const buf = Buffer.from(await res.arrayBuffer());
    const names = []; let off = 0;
    while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
      const csize = buf.readUInt32LE(off + 18), nlen = buf.readUInt16LE(off + 26), xlen = buf.readUInt16LE(off + 28), crc = buf.readUInt32LE(off + 14);
      const name = buf.subarray(off + 30, off + 30 + nlen).toString('utf8');
      const data = require('node:zlib').inflateRawSync(buf.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize));
      assert.equal(require('node:zlib').crc32 ? require('node:zlib').crc32(data) : crc, crc, 'the checksum of ' + name);
      names.push(name); off += 30 + nlen + xlen + csize;
    }
    assert.ok(names.includes('contracts.json') && names.includes('workspace.json') && names.includes('users.json'), names.join(','));
    assert.ok(names.filter(n => n.startsWith('files/') && /load-\d\.pdf$/.test(n)).length === 4, 'the four big files: ' + names.join(','));
  });

  test('ATTACK (another role): a Viewer or editor cannot start an export (403), and the job list is admins\' only', async () => {
    assert.equal((await W.unrestricted.raw('/api/export/workspace.zip')).status, 403);
    assert.equal((await W.unrestricted.raw('/api/jobs')).status, 403);
  });
});
