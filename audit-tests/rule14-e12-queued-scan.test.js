'use strict';
/* RULES 14/15 JOINED TO E12 (security round 2, 8 Dec 2026). The Mailroom now files from a stored queue; E12 says every
   attachment goes through the one file gate (byte check + virus scan) and a scanner that cannot answer must never let a
   file be filed unscanned. Together: when the scanner is down, the queued email is KEPT (not filed, not dropped) and
   tried again; once the scanner answers, it is filed — once, scanned. A real local HTTP scanner stand-in (a child
   process) answers 503 while a flag file exists, and { clean } after. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sqlite = require('node:sqlite');
const { spawn } = require('node:child_process');
const H = require('../test/helpers');

const KEY = 'rule14-e12-mailroom-key-0000000001';
const FLAG = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hati-scan-')), 'down');
const STANDIN = `
const http = require('http'), fs = require('fs');
const flag = process.argv[1];
const srv = http.createServer((req, res) => { const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => {
  const all = Buffer.concat(parts); const down = fs.existsSync(flag);
  process.stdout.write((down ? 'refused ' : 'scanned ') + all.length + '\\n');
  if (down) { res.writeHead(503); res.end('busy'); return; }
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ clean: true })); }); });
srv.listen(0, '127.0.0.1', () => process.stdout.write('port ' + srv.address().port + '\\n'));
`;
function standIn() {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['-e', STANDIN, FLAG], { stdio: ['ignore', 'pipe', 'inherit'] });
    const log = []; let out = '';
    p.stdout.on('data', d => { out += d; let i; while ((i = out.indexOf('\n')) >= 0) { const line = out.slice(0, i); out = out.slice(i + 1);
      const m = /^port (\d+)/.exec(line); if (m) resolve({ port: Number(m[1]), log, stop: () => new Promise(r => { p.once('exit', r); p.kill(); }) });
      else log.push(line); } });
    p.once('error', reject);
  });
}
const PDF = n => Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% queued ' + n + ' ' + Date.now() + '\n%%EOF\n');
const until = async (fn, ms = 20000, step = 100) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, step)); } };
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
const filedBySubject = (dir, subject) => withDb(dir, d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
  .filter(c => ((c.migration || {}).mailroom || {}).subject === subject));

describe('Rules 14 + E12 — a queued email meets a scanner that cannot answer', () => {
  let h, W, av;
  before(async () => {
    av = await standIn();
    h = await H.startHati({ FILE_SCAN_URL: 'http://127.0.0.1:' + av.port + '/scan', HATI_JOB_RETRY_MS: '300' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    assert.equal(r.status, 200);
  });
  after(async () => { await h.stop(); if (av) await av.stop(); try { fs.rmSync(path.dirname(FLAG), { recursive: true, force: true }); } catch (_) {} });

  const post = body => h.client('mail').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body });

  test('scanner down: the sender is told it was KEPT, nothing is filed unscanned, the job waits to be tried again', async () => {
    fs.writeFileSync(FLAG, '1');
    const seen = av.log.length;
    const r = await post({ from: 'a@b.example', subject: 'scan down', messageId: '<scan-down@b.example>',
      attachments: [{ filename: 'one.pdf', content: PDF(1).toString('base64') }] });
    assert.equal(r.status, 202, r.text);
    assert.equal(r.json.queued, true); assert.equal(r.json.filed, 0);
    assert.equal(r.json.scanFailed, true, 'the answer says the scanner could not look: ' + r.text);
    assert.match(String(r.json.error), /virus scanner/i);
    assert.ok(r.json.job, 'it names the job it was kept as');
    assert.equal(r.json.messageId === undefined || typeof r.json.messageId === 'string', true);
    assert.ok(av.log.slice(seen).some(l => /^refused/.test(l)), 'the bytes really went to the scanner, which refused to answer');
    /* it keeps trying, and stays unfiled while the scanner is down */
    await until(() => av.log.slice(seen).filter(l => /^refused/.test(l)).length >= 2, 10000);
    assert.ok(av.log.slice(seen).filter(l => /^refused/.test(l)).length >= 2, 'tried again by itself');
    assert.equal(filedBySubject(h.dataDir, 'scan down').length, 0, 'never filed unscanned');
    const job = withDb(h.dataDir, d => d.prepare('SELECT status, error FROM jobs WHERE id=?').get(r.json.job));
    assert.ok(job && (job.status === 'queued' || job.status === 'running'), 'the job is still in the queue: ' + JSON.stringify(job));
    assert.ok(withDb(h.dataDir, d => d.prepare('SELECT 1 FROM job_payloads WHERE id=?').get(r.json.job)), 'its saved email is kept (not dropped)');
    assert.ok(!/ECONNREFUSED|fetch failed|TypeError/i.test(String(job.error)), 'the stored sentence is our own words (Rule 9): ' + job.error);

    /* the scanner answers again: the same job files the email, once, scanned */
    fs.rmSync(FLAG, { force: true });
    assert.ok(await until(() => filedBySubject(h.dataDir, 'scan down').length === 1, 30000), 'filed once the scanner answers');
    await new Promise(res => setTimeout(res, 700));
    assert.equal(filedBySubject(h.dataDir, 'scan down').length, 1, 'once');
    const done = withDb(h.dataDir, d => d.prepare('SELECT status, result FROM jobs WHERE id=?').get(r.json.job));
    assert.equal(done.status, 'done');
    assert.equal((JSON.parse(done.result).scan || {}).state, 'clean', 'the filing it made was scanned clean');
    assert.ok(av.log.slice(seen).some(l => /^scanned/.test(l)), 'the scanner did look');
  });

  test('another angle: a program named .pdf in a queued email is refused by the gate in the job, the clean file beside it filed', async () => {
    const EXE = Buffer.concat([Buffer.from([0x4D, 0x5A, 0x90, 0x00]), Buffer.from('This program cannot be run in DOS mode.'), Buffer.alloc(100, 0x41)]);
    const r = await post({ from: 'a@b.example', subject: 'mixed', messageId: '<mixed@b.example>',
      attachments: [{ filename: 'evil.pdf', contentType: 'application/pdf', content: EXE.toString('base64') },
        { filename: 'good.pdf', content: PDF(2).toString('base64') }] });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.filed, 1);
    assert.equal(r.json.scan && r.json.scan.state, 'clean');
    assert.match(r.json.skipped.map(s => s.why).join(' '), /program|bytes/i);
    assert.equal(r.json.repeatChecked, true); assert.equal(r.json.messageId, 'mixed@b.example');
  });
});
