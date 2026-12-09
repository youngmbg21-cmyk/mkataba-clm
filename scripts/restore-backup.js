#!/usr/bin/env node
/* THE RESTORE, TESTED (security round 2, Rule 7, 7 Dec 2026).
   Puts a HaTi backup back as the database a server starts on.

     node scripts/restore-backup.js <backup file> <data folder> [--accept-unverified "<why you accept it>"]

   <backup file>  a backup HaTi made: <data folder>/backups/hati-….db, or the off-server copy hati-….db.gz
   <data folder>  the folder HaTi runs on (its HATI_DATA; on Render /var/data)

   STOP HaTi FIRST (on Render: suspend the service, run this from its Shell, then resume it).
   The file is checked before anything is touched: it must be a whole, healthy SQLite database holding HaTi's own
   tables, or nothing happens. A database already in the folder is never deleted: it is moved aside to
   hati.db.before-restore-<time> (with its -wal and -shm), so a restore can itself be undone.
   audit-tests/rule7-backup-restore.test.js runs this script on every test run: last night's copy, restored into a
   fresh folder, opened by a new server, the known contract found.

   THE MANIFEST IS CHECKED (Rule 8 deep audit D13, 8 Dec 2026). HaTi writes <backup>.manifest.json beside every backup:
   the file's SHA-256 and the history chain's last entry, fingerprinted with HATI_INTEGRITY_KEY (the host's secret; run
   this with the same HATI_INTEGRITY_KEY set). The restore REFUSES when the manifest is missing, made without the key,
   or does not match the file — a backup changed after it was made. Only an explicit
     --accept-unverified "<why>"
   restores such a file; it is said loudly here, and a note is left in the data folder so HaTi says it to the admins
   at its next start. HONEST: whoever can replace the database file can also skip this script; the manifest makes a
   changed backup DETECTED, and the history chain names what is missing from a file that was not HaTi's own. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const HATI_TABLES = ['contracts', 'users', 'settings', 'sessions', 'files'];
const say = s => process.stdout.write(s + '\n');
const fail = (s, code = 1) => { process.stderr.write('Restore refused: ' + s + '\n'); process.exit(code); };

const argv = process.argv.slice(2);
const accIx = argv.indexOf('--accept-unverified');
const accept = accIx >= 0 ? String(argv[accIx + 1] || '').trim() : null;
if (accIx >= 0) argv.splice(accIx, 2);
const [file, dataDir] = argv;
if (!file || !dataDir) fail('usage: node scripts/restore-backup.js <backup file> <data folder> [--accept-unverified "<why>"]', 2);
if (accIx >= 0 && accept.length < 10) fail('--accept-unverified needs a reason of at least ten characters, in quotes', 2);
if (!fs.existsSync(file) || !fs.statSync(file).isFile()) fail('no such backup file: ' + file);

/* an off-server copy is gzipped: unpack it beside the system's temporary files first */
let source = file, scratch = null;
const head = fs.readFileSync(file).subarray(0, 2);
if (head[0] === 0x1f && head[1] === 0x8b) {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-restore-'));
  source = path.join(scratch, 'backup.db');
  try { fs.writeFileSync(source, zlib.gunzipSync(fs.readFileSync(file))); } catch (e) { fail('the .gz file could not be unpacked (' + e.message + ')'); }
}
const cleanUp = () => { if (scratch) try { fs.rmSync(scratch, { recursive: true, force: true }); } catch (_) {} };

/* CHECKED BEFORE ANYTHING IS TOUCHED */
let counts;
try {
  if (fs.readFileSync(source).subarray(0, 16).toString('latin1') !== 'SQLite format 3\u0000') throw new Error('not an SQLite database');
  const d = new DatabaseSync(source, { readOnly: true });
  try {
    const ok = d.prepare('PRAGMA integrity_check').all().map(r => Object.values(r)[0]);
    if (ok.length !== 1 || ok[0] !== 'ok') throw new Error('the database is damaged: ' + ok.slice(0, 3).join('; '));
    const have = new Set(d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    const missing = HATI_TABLES.filter(t => !have.has(t));
    if (missing.length) throw new Error('not a HaTi backup (no ' + missing.join(', ') + ' table)');
    counts = { contracts: d.prepare('SELECT COUNT(*) n FROM contracts').get().n, users: d.prepare('SELECT COUNT(*) n FROM users').get().n };
  } finally { d.close(); }
} catch (e) { cleanUp(); fail(e.message); }

/* THE MANIFEST (D13): beside the file as <name>.manifest.json — for an off-server .gz, beside it without the .gz */
const crypto = require('node:crypto');
const unverified = (() => {
  const base = file.replace(/\.gz$/, '');
  const mf = [base + '.manifest.json', file + '.manifest.json'].find(f => fs.existsSync(f));
  if (!mf) return 'no manifest was found beside the backup (' + path.basename(base) + '.manifest.json)';
  let m; try { m = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch (e) { return 'the manifest cannot be read (' + e.message + ')'; }
  const key = String(process.env.HATI_INTEGRITY_KEY || '').trim();
  if (key.length < 32) return 'HATI_INTEGRITY_KEY is not set here (or is shorter than 32 characters), so the manifest cannot be checked';
  const body = JSON.stringify([m.v, m.file, m.at, m.bytes, m.sha256, m.chainSeq, m.chainHead, m.contracts]);
  const want = crypto.createHmac('sha256', key).update(body, 'utf8').digest('hex');
  if (typeof m.mac !== 'string' || m.mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(m.mac), Buffer.from(want)))
    return 'the manifest was not made with this HaTi\'s key (or was changed)';
  const buf = fs.readFileSync(source);
  if (buf.length !== m.bytes || crypto.createHash('sha256').update(buf).digest('hex') !== m.sha256) return 'the backup file does not match its manifest: it was changed after HaTi made it';
  try {
    const d = new DatabaseSync(source, { readOnly: true });
    try { const h = d.prepare('SELECT seq, row_hash FROM history_chain ORDER BY seq DESC LIMIT 1').get() || { seq: 0, row_hash: 'GENESIS' };
      if (h.seq !== m.chainSeq || h.row_hash !== m.chainHead) return 'the history chain in the file does not end where the manifest says'; } finally { d.close(); }
  } catch (e) { return 'the history chain in the file cannot be read (' + e.message + ')'; }
  return null;
})();
if (unverified && accept === null) {
  cleanUp();
  fail('this backup cannot be verified: ' + unverified + '.\n  Nothing was touched. If you are sure, run it again with --accept-unverified "<why you accept it>";'
    + ' HaTi will then tell its admins at the next start.', 3);
}
if (unverified) {
  process.stderr.write('\n!!! WARNING: RESTORING A BACKUP THAT COULD NOT BE VERIFIED !!!\n  ' + unverified + '.\n  Accepted by hand: "' + accept + '".\n'
    + '  HaTi will tell its admins at the next start.\n\n');
} else say('The backup matches its manifest (made by this HaTi, unchanged since).');

/* WHAT WAS THERE IS MOVED ASIDE, NEVER DELETED */
fs.mkdirSync(dataDir, { recursive: true });
const live = path.join(dataDir, 'hati.db');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
if (fs.existsSync(live)) {
  for (const ext of ['', '-wal', '-shm']) if (fs.existsSync(live + ext)) fs.renameSync(live + ext, path.join(dataDir, 'hati.db.before-restore-' + stamp + ext));
  say('The database that was there is kept as hati.db.before-restore-' + stamp);
} else {
  for (const ext of ['-wal', '-shm']) if (fs.existsSync(live + ext)) fs.renameSync(live + ext, path.join(dataDir, 'hati.db.before-restore-' + stamp + ext));
}
fs.copyFileSync(source, live + '.restoring');
fs.renameSync(live + '.restoring', live);
/* EVERY RESTORE IS WRITTEN DOWN: a note in the data folder, read once by HaTi's next start into its protections' log —
   when, from which copy, and whether it was verified (an unverified one is also shown to admins) */
const note = path.join(dataDir, 'hati.db.restored.json');
fs.writeFileSync(note, JSON.stringify({ at: new Date().toISOString(), file: path.basename(file), verified: !unverified,
  ...(unverified ? { why: unverified, reason: accept } : {}) }, null, 2));
cleanUp();
say(`Restored ${path.basename(file)} into ${dataDir}: ${counts.contracts} contracts, ${counts.users} people. Start HaTi again.`);
