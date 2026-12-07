#!/usr/bin/env node
/* THE RESTORE, TESTED (security round 2, Rule 7, 7 Dec 2026).
   Puts a HaTi backup back as the database a server starts on.

     node scripts/restore-backup.js <backup file> <data folder>

   <backup file>  a backup HaTi made: <data folder>/backups/hati-….db, or the off-server copy hati-….db.gz
   <data folder>  the folder HaTi runs on (its HATI_DATA; on Render /var/data)

   STOP HaTi FIRST (on Render: suspend the service, run this from its Shell, then resume it).
   The file is checked before anything is touched: it must be a whole, healthy SQLite database holding HaTi's own
   tables, or nothing happens. A database already in the folder is never deleted: it is moved aside to
   hati.db.before-restore-<time> (with its -wal and -shm), so a restore can itself be undone.
   audit-tests/rule7-backup-restore.test.js runs this script on every test run: last night's copy, restored into a
   fresh folder, opened by a new server, the known contract found. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const HATI_TABLES = ['contracts', 'users', 'settings', 'sessions', 'files'];
const say = s => process.stdout.write(s + '\n');
const fail = (s, code = 1) => { process.stderr.write('Restore refused: ' + s + '\n'); process.exit(code); };

const [file, dataDir] = process.argv.slice(2);
if (!file || !dataDir) fail('usage: node scripts/restore-backup.js <backup file> <data folder>', 2);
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
cleanUp();
say(`Restored ${path.basename(file)} into ${dataDir}: ${counts.contracts} contracts, ${counts.users} people. Start HaTi again.`);
