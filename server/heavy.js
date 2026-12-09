/* ============================================================
   HEAVY WORK OFF THE REQUEST LINE (security round 2, Rule 15, 7 Dec 2026)
   ============================================================
   Node answers every request on ONE line. Work that holds that line for a second — zipping the whole workspace,
   checksumming and deflating forty megabytes, decoding an email of ten 12 MB attachments, sealing and hashing them —
   holds every other person's request for that second too (the load test measured a sign-in waiting three seconds
   behind an export). So that work runs HERE, on a worker thread beside the line, and the server only waits for the
   answer without blocking (`heavyRun`).

   This one file is both sides: required by server/server.js it is the POOL (one worker, made when first needed, made
   again if it ever stops); started as a worker it is the WORKER and answers the tasks below. The pieces both sides
   need — the ZIP writer, the sealing format of a stored file, the Mailroom's reading of a file's bytes — live here
   once, so the worker and the server cannot drift apart.

   The worker is given the server's sealing keys (the same process's memory) so a document is sealed before it ever
   comes back to the line; it writes nothing, reads no database and sends nothing anywhere. */
const crypto = require('crypto');
const zlib = require('zlib');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { hatiQuiet } = require('../js/quiet.js');   // Rule 10: every catch here says what it caught (security round 2)

/* ---- the ZIP writer (E8-T4: deflate, built-ins only) ---- */
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
function crc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;   // node's own, in C++
  let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
}
function makeZip(files) { // files: [{name, data:Buffer}]
  const chunks = [], central = []; let offset = 0;
  const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n >>> 0); return b; };
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; };
  for (const f of files) {
    const data = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data.buffer || f.data, f.data.byteOffset || 0, f.data.byteLength);
    const name = Buffer.from(f.name, 'utf8');
    const comp = zlib.deflateRawSync(data);
    const crc = crc32(data);
    const local = Buffer.concat([u32(0x04034b50), u16(20), u16(0), u16(8), u16(0), u16(0), u32(crc), u32(comp.length), u32(data.length), u16(name.length), u16(0), name, comp]);
    chunks.push(local);
    central.push(Buffer.concat([u32(0x02014b50), u16(20), u16(20), u16(0), u16(8), u16(0), u16(0), u32(crc), u32(comp.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name]));
    offset += local.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.concat([u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(offset), u16(0)]);
  return Buffer.concat([...chunks, cd, end]);
}

/* ---- THE SEALING FORMAT (E11/E2): iv(12) | tag(16) | ciphertext, AES-256-GCM, bound to a context ---- */
function sealWith(key, buf, ctx) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(String(ctx), 'utf8'));
  const ct = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]);
}
/* → { buf, old } (old: opened only by an older key), or null when it does not open */
function openWith(keys, packed, ctx) {
  if (!Buffer.isBuffer(packed) || packed.length < 28) return null;
  const iv = packed.subarray(0, 12), tag = packed.subarray(12, 28), ct = packed.subarray(28);
  for (let i = 0; i < keys.length; i++) {
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', keys[i], iv);
      d.setAAD(Buffer.from(String(ctx), 'utf8')); d.setAuthTag(tag);
      return { buf: Buffer.concat([d.update(ct), d.final()]), old: i > 0 };
    } catch (_) { hatiQuiet('heavy:openWith', _); /* not this key: the next, else refused */ }
  }
  return null;
}

/* ---- A FILE IS JUDGED BY ITS BYTES, NOT BY THE LABEL THE MAIL GAVE IT (Deep Check R22-5) ----
   The mail's content type was the whole test: an old .doc (refused at every other door, because nothing reads it) was
   filed as a contract nobody can read, bytes that only CLAIMED to be a PDF were filed, and a real PDF the provider
   labelled "application/octet-stream" was turned away. The bytes say what the file is; the label is not asked. */
const MAILROOM_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function mailroomKindOf(bytes) {
  if (!bytes || !bytes.length) return { why: 'empty' };
  const head = bytes.subarray(0, 1024).toString('latin1');
  if (head.includes('%PDF-')) return { type: 'application/pdf' };
  if (bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0)
    return { why: 'an old Word file (.doc), which HaTi cannot read — save it as .docx or PDF and send it again' };
  if (bytes[0] === 0x50 && bytes[1] === 0x4B && bytes.includes('word/document')) return { type: MAILROOM_DOCX };
  return { why: 'not a document HaTi reads' };
}

/* THE FINGERPRINT OF AN EMAIL (W1/W3): what the email IS, whatever its provider calls each part. Each part is a field
   the sending services name in their own ways (from; date or a Date header; subject; the plain words and the HTML),
   then each attachment's SHA-256 over its name and decoded bytes (so a re-wrapped base64 is the same file). The parts are joined as JSON, so no two different emails
   can run together into one string. Answers the hex SHA-256. */
const MAILROOM_FP_TEXT = ['text', 'plain', 'body-plain', 'TextBody', 'textBody', 'stripped-text', 'body'];
const MAILROOM_FP_HTML = ['html', 'body-html', 'HtmlBody', 'htmlBody', 'stripped-html'];
function mailroomFingerprintOf(b, atts) {
  const str = v => typeof v === 'string' ? v : '';
  const first = names => { for (const n of names) if (typeof b[n] === 'string' && b[n]) return b[n]; return ''; };
  const headerDate = (() => {
    const hs = b.headers;
    if (Array.isArray(hs)) for (const x of hs) {
      const name = Array.isArray(x) ? x[0] : (x && x.name), value = Array.isArray(x) ? x[1] : (x && x.value);
      if (/^date$/i.test(String(name || ''))) return str(value);
    }
    else if (hs && typeof hs === 'object') for (const k of Object.keys(hs)) if (/^date$/i.test(k)) return str(hs[k]);
    return '';
  })();
  const parts = [str(b.from).trim().toLowerCase(), (first(['date', 'Date']) || headerDate).trim(), str(b.subject).trim(),
    first(MAILROOM_FP_TEXT), first(MAILROOM_FP_HTML),
    atts.map(f => crypto.createHash('sha256').update(String((f && f.filename) || '') + '\0', 'utf8')
      .update(Buffer.from(String((f && f.content) || ''), 'base64')).digest('hex'))];
  return crypto.createHash('sha256').update(JSON.stringify(parts), 'utf8').digest('hex');
}

/* ============ THE WORKER ============ */
if (!isMainThread && workerData && workerData.hatiHeavy) {
  const keys = (workerData.keys || []).map(k => Buffer.from(k));
  const fileMagic = Buffer.from(workerData.fileMagic || 'HSE1', 'latin1');
  const asBuf = v => Buffer.isBuffer(v) ? v : Buffer.from(v.buffer || v, v.byteOffset || 0, v.byteLength);
  /* ITS OWN CONNECTION TO THE SAME DATABASE: node's SQLite waits for the disk, so a big write (an email's documents,
     forty megabytes; overwriting them when they go, secure_delete) waits HERE, never on the request line. Same
     settings as the server's connection. */
  let _db = null;
  const db = () => {
    if (_db) return _db;
    const { DatabaseSync } = require('node:sqlite');
    _db = new DatabaseSync(workerData.dbPath);
    for (const p of ['PRAGMA busy_timeout = 5000', 'PRAGMA journal_mode = WAL', 'PRAGMA secure_delete = ON']) { try { _db.exec(p); } catch (_) { hatiQuiet('heavy:db', _); /* as the server's */ } }
    return _db;
  };
  const txn = fn => { const d = db(); d.exec('BEGIN IMMEDIATE'); try { const v = fn(d); d.exec('COMMIT'); return v; } catch (e) { try { d.exec('ROLLBACK'); } catch (_) { hatiQuiet('heavy:txn', _); /* gone with it */ } throw e; } };
  const fileOpen = (row, ctxOf) => {
    if (!row || !row.data) return null;
    const v = asBuf(row.data);
    if (!v.subarray(0, 4).equals(fileMagic)) return null;
    const r = openWith(keys, v.subarray(4), ctxOf(row.id));
    return r ? r.buf.toString('utf8') : null;
  };
  const held = new Map();   // a Mailroom job's sealed documents, between its reading and its writing
  const TASKS = {
    /* started with the server, so the first email after a start never waits for the thread to be made or the database opened */
    ready() { db(); return true; },
    seal({ buf, ctx }) { return sealWith(keys[0], asBuf(buf), ctx); },
    zip({ files }) { return makeZip(files.map(f => ({ name: f.name, data: asBuf(f.data) }))); },
    /* SAVED FIRST (Rule 14): a job and what it carries, sealed under the job's own id, written here */
    jobSave({ id, kind, raw, ctx, tries, about, at }) {
      const sealed = sealWith(keys[0], asBuf(raw), ctx);
      txn(d => {
        d.prepare('INSERT INTO jobs (id, kind, status, tries, max_tries, next_at, about, lane, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .run(id, kind, 'queued', 0, tries, at, about, kind, at, at);
        d.prepare('INSERT INTO job_payloads (id, payload) VALUES (?,?)').run(id, sealed);
      });
      return { id };
    },
    /* a finished job's payload goes (overwritten on disk, secure_delete) — here, where the write waits */
    jobDrop({ id }) { db().prepare('DELETE FROM job_payloads WHERE id=?').run(id); return { ok: true }; },
    /* files written for a filing that then failed are taken back */
    filesDrop({ ids }) { const st = db().prepare('DELETE FROM files WHERE id=?'); txn(() => { for (const id of ids) st.run(id); }); return { ok: true }; },
    /* THE WHOLE-WORKSPACE ZIP: the documents (heads made by the server, which decides what may go) and every stored
       file the server named, each opened from its sealed form (E2) — one that does not open stays out */
    zipWorkspace({ head, fileIds, fileCtx }) {
      const files = head.map(f => ({ name: f.name, data: asBuf(f.data) }));
      const st = db().prepare('SELECT id, name, mime, data FROM files WHERE id=?');
      for (const fid of fileIds) {
        const row = st.get(fid);
        const data = fileOpen(row, id => fileCtx + id);
        if (data == null) continue;
        const m = String(data).match(/^data:([^;]*);base64,(.*)$/);
        if (m) files.push({ name: 'files/' + row.id + '__' + String(row.name || 'file').replace(/[^\w.\-]/g, '_'), data: Buffer.from(m[2], 'base64') });
      }
      return makeZip(files);
    },
    /* THE MAILROOM'S READING OF A SAVED EMAIL: opened from its sealed form, read as JSON, and each of its first `max`
       attachments decoded, judged by its bytes, turned into the files table's data URL, hashed the way the browser
       hashes an upload (over the data URL), sealed and written to the files table under a new id (one transaction).
       Nothing here decides what is filed: the server does, with these facts, and takes back the files it does not
       file (filesDrop). */
    mailroomRead({ jobId, ctx, max, maxBytes, fileCtx }) {
      const jr = db().prepare('SELECT payload FROM job_payloads WHERE id=?').get(jobId);
      const opened = jr && jr.payload ? openWith(keys, asBuf(jr.payload), ctx) : null;
      if (!opened) return { bad: 'unopened' };
      let b;
      try { b = JSON.parse(opened.buf.toString('utf8')); } catch (_) { hatiQuiet('heavy:mailroomRead (1)', _); return { bad: 'json' }; }
      if (!b || typeof b !== 'object' || Array.isArray(b)) return { bad: 'shape' };
      const atts = Array.isArray(b.attachments) ? b.attachments : [];
      /* the email as it came, less each attachment's content (the bytes come back below): the server checks this
         against the route's shape (Rule 6) exactly as it would check the whole body — every field, every key */
      const meta = Array.isArray(b.attachments)
        ? { ...b, attachments: atts.map(f => (f && typeof f === 'object' && !Array.isArray(f)) ? { ...f, content: typeof f.content === 'string' ? '' : f.content } : f) }
        : b;
      const files = atts.slice(0, max).map(f => {
        let bytes = null;
        try { bytes = Buffer.from(String((f && f.content) || ''), 'base64'); } catch (_) { hatiQuiet('heavy:mailroomRead (2)', _); bytes = null; }
        if (!bytes || !bytes.length) return { empty: true };
        if (bytes.length > maxBytes) return { over: true };
        const kind = mailroomKindOf(bytes);
        /* the decoded bytes go back to the server too, for the one file gate (E12: the byte check and the virus scan),
           handed over, not copied */
        if (!kind.type) return { kind, bytes };
        const dataUrl = `data:${kind.type};base64,${bytes.toString('base64')}`;
        const fileId = 'f_' + crypto.randomBytes(10).toString('hex');
        const urlBuf = Buffer.from(dataUrl, 'utf8');
        return { kind, bytes, size: bytes.length, fileId, dataUrlLength: dataUrl.length, name: String((f && f.filename) || ''),
          fileHash: crypto.createHash('sha256').update(urlBuf).digest('hex'),
          sealed: Buffer.concat([fileMagic, sealWith(keys[0], urlBuf, fileCtx + fileId)]) };
      });
      /* held here until the server says which to keep (mailroomWrite) or that none are wanted (mailroomForget) */
      held.set(jobId, files.map(f => f.sealed ? { fileId: f.fileId, sealed: f.sealed, type: f.kind.type } : null));
      for (const f of files) { delete f.sealed; delete f.name; }
      return { meta, files };
    },
    /* THE EMAIL'S FINGERPRINT (W1/W3, owner 9 Dec 2026): an email with no Message-ID is known by its sender, date,
       subject, words and every attachment's own fingerprint — so the same email sent again (a retry after a crash
       included) is filed once, ever. Made over EVERY attachment, past the tenth too, from the bytes as sent. Asked
       only for an email that has NO Message-ID: decoding and hashing every attachment again is real work, and an
       email with an id has no use for it (Rule 15: it held other people's sign-ins on a small machine). */
    mailroomFp({ jobId, ctx }) {
      const jr = db().prepare('SELECT payload FROM job_payloads WHERE id=?').get(jobId);
      const opened = jr && jr.payload ? openWith(keys, asBuf(jr.payload), ctx) : null;
      if (!opened) return { fp: null };
      let b;
      try { b = JSON.parse(opened.buf.toString('utf8')); } catch (_) { hatiQuiet('heavy:mailroomFp', _); return { fp: null }; }
      if (!b || typeof b !== 'object' || Array.isArray(b)) return { fp: null };
      return { fp: mailroomFingerprintOf(b, Array.isArray(b.attachments) ? b.attachments : []) };
    },
    /* the documents the server is filing, written to the files table in one transaction, under the names it files
       them by (cleaned as it always has); the rest dropped */
    mailroomWrite({ jobId, keep }) {
      const list = held.get(jobId) || []; held.delete(jobId);
      const at = new Date().toISOString();
      const ins = db().prepare('INSERT INTO files (id,name,mime,data,created_at) VALUES (?,?,?,?,?)');
      txn(() => { for (const k of keep) { const f = list[k.i]; if (!f || f.fileId !== k.fileId) throw new Error('a document to file was not held'); ins.run(f.fileId, k.name, f.type, f.sealed, at); } });
      return { ok: true };
    },
    mailroomForget({ jobId }) { held.delete(jobId); return { ok: true }; },
  };
  parentPort.on('message', ({ id, task, args }) => {
    try {
      const out = TASKS[task](args);
      const moves = [];
      const walk = v => { if (Buffer.isBuffer(v) && v.byteOffset === 0 && v.buffer.byteLength === v.length) moves.push(v.buffer);
        else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object' && !Buffer.isBuffer(v)) Object.values(v).forEach(walk); };
      walk(out);
      parentPort.postMessage({ id, ok: true, out }, [...new Set(moves)]);
    } catch (e) {
      parentPort.postMessage({ id, ok: false, error: String((e && e.stack) || e) });
    }
  });
}

/* ============ THE POOL (the server's side) ============ */
let _worker = null, _seq = 0;
const _pending = new Map();
let _setup = null;
/* the server says once what the worker needs (its sealing keys) */
function heavySetup(opts) { _setup = opts; }
function heavyWorker() {
  if (_worker) return _worker;
  if (!_setup) throw new Error('heavySetup was not called');
  const w = new Worker(__filename, { workerData: { hatiHeavy: true, keys: _setup.keys, fileMagic: _setup.fileMagic, dbPath: _setup.dbPath } });
  w.unref();
  w.on('message', ({ id, ok, out, error }) => {
    const p = _pending.get(id); if (!p) return;
    _pending.delete(id);
    if (ok) p.resolve(out); else p.reject(new Error('heavy work failed: ' + error));
  });
  const lost = why => {
    if (_worker === w) _worker = null;
    for (const [id, p] of _pending) { if (p.w === w) { _pending.delete(id); p.reject(new Error('the heavy-work thread stopped: ' + why)); } }
  };
  w.on('error', e => lost(String((e && e.message) || e)));
  w.on('exit', code => lost('exit ' + code));
  _worker = w;
  return w;
}
/* one task on the worker, answered as a promise; the buffers named in `moves` are handed over, not copied */
function heavyRun(task, args, moves) {
  return new Promise((resolve, reject) => {
    let w;
    try { w = heavyWorker(); } catch (e) { reject(e); return; }
    const id = ++_seq;
    _pending.set(id, { resolve, reject, w });
    w.ref();
    const done = () => { if (![..._pending.values()].some(p => p.w === w)) w.unref(); };
    const p = _pending.get(id);
    p.resolve = (v => { done(); resolve(v); });
    p.reject = (e => { done(); reject(e); });
    try { w.postMessage({ id, task, args }, moves || []); }
    catch (e) { _pending.delete(id); done(); reject(e); }
  });
}
const toBuf = v => v == null ? v : Buffer.isBuffer(v) ? v : Buffer.from(v.buffer || v, v.byteOffset || 0, v.byteLength);

module.exports = { crc32, makeZip, sealWith, openWith, mailroomKindOf, mailroomFingerprintOf, MAILROOM_DOCX, heavySetup, heavyRun, toBuf };
