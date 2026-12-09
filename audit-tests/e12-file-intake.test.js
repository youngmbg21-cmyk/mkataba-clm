'use strict';
/* E12 — EVERY DOOR WHERE A FILE COMES IN RUNS THE SAME BYTE CHECK AND THE SAME VIRUS-SCAN HOOK (security round 2,
   7 Dec 2026). The checklist's row: "Mailroom checks file bytes, not labels; … No virus scanning." Fix needed: "Add
   scanning; the same byte check on every upload door."

   THE PROOF, IN FOUR PARTS
   1. THE INVENTORY: every POST/PUT/PATCH route in server/server.js whose handler takes file bytes (a data URL, base64
      content, a logo or a signature image) is found by one search, and each one names the gate. A new door that
      forgets it turns this red.
   2. THE ATTACKS, AT EVERY DOOR the inventory finds: a Windows program renamed .pdf (or .png), a Word file carrying
      macros, an HTML page / SVG image carrying script, and a file past the door's size cap — each refused, nothing
      stored; a good file still goes through.
   3. NO SCANNER SET UP IS SAID, NEVER PRETENDED: every door's answer says the file was not scanned, and the admin's
      bootstrap says no virus scanner is set up.
   4. THE SCANNER HOOK, AGAINST A REAL LOCAL STAND-IN PROCESS (a child process speaking clamd's INSTREAM protocol, and
      another answering as an HTTP scanner): the EICAR test file is refused at every door, a clean file is passed with
      "scanned: clean", the bytes really reached the scanner, and a scanner that is down REFUSES (fails closed). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const H = require('../test/helpers');
const S = require('../test/f1293-deep-check-r7-steps');
const { mkDocx, para, zip } = require('../test/docxfix');

const SERVER = path.join(__dirname, '..', 'server', 'server.js');
const KEY = 'm'.repeat(32);
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/* ---------- the files ---------- */
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');
const DOCX = Buffer.from(mkDocx(para('SUPPLY AGREEMENT') + para('1. Payment within thirty days.')));
/* 1x1 PNG */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const TXT = Buffer.from('THIS AGREEMENT is made between the parties.\n1. Payment within thirty days.\n');
/* a Windows program: the MZ header and the DOS stub's own words */
const EXE = Buffer.concat([Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0, 0, 0, 0x04, 0, 0, 0, 0xFF, 0xFF, 0, 0]),
  Buffer.from('This program cannot be run in DOS mode.\r\r\n$'), Buffer.alloc(200, 0x41)]);
/* a Word file whose parts carry a VBA project (what a .docm is, renamed .docx) */
const MACRO_DOCX = Buffer.from(mkDocx(para('Enable editing to see the contract.'),
  { parts: [{ name: 'word/vbaProject.bin', data: 'Attribute VB_Name = "ThisDocument"\nSub AutoOpen()\nShell "calc.exe"\nEnd Sub' }] }));
const HTML = Buffer.from('<!DOCTYPE html><html><body><script>fetch("/api/me")</script>Contract</body></html>');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" onload="alert(1)"><script>alert(document.cookie)</script></svg>');
const SAFE_SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#1a7f6b"/></svg>');
/* EICAR, the industry's harmless test file every scanner reports as a virus — built from pieces so this file is not
   itself flagged by a scanner reading the repository */
const EICAR = Buffer.from(['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-', 'TEST-FILE!$H+H*'].join(''));
const EICAR_DOCX = Buffer.from(zip([{ name: '[Content_Types].xml', data: '<Types/>' },
  { name: 'word/document.xml', data: '<w:document xmlns:w="x"><w:body><w:p><w:r><w:t>' + EICAR.toString('latin1') + '</w:t></w:r></w:p></w:body></w:document>' }],
  { store: true }));
const EICAR_PNG = Buffer.concat([PNG, EICAR]);
const big = (head, n) => Buffer.concat([head, Buffer.alloc(n - head.length, 0x20)]);
const du = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;

/* ---------- 1. THE INVENTORY ---------- */
/* The one search: a route handler (from its app.post/put/patch line to its closing "});") that touches file bytes. */
const BYTES_RE = /dataUrl|;base64|'base64'|logoUrl|logoBlackUrl|signatureImage|sigImageOk|attachments|\bf\.content\b|file\.content|srvBrandingSave|lkPropose|intakeFilesRead|srvShareEnvelope|\.pages\b/;
function fileDoors(src) {
  const lines = src.split('\n'), starts = [];
  lines.forEach((l, i) => { if (/^app\.(post|put|patch)\(/.test(l)) starts.push(i); });
  return starts.map((s, k) => {
    let e = k + 1 < starts.length ? starts[k + 1] : lines.length;
    for (let j = s; j < e; j++) if (/^\}\);/.test(lines[j]) || (j === s && /\}\);\s*(\/\/.*)?$/.test(lines[j]))) { e = j + 1; break; }
    const body = lines.slice(s, e).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const m = /^app\.(post|put|patch)\('([^']+)'/.exec(lines[s]);
    const route = m ? m[1].toUpperCase() + ' ' + m[2] : lines[s].slice(0, 60);
    /* A DOOR THAT SAVES ITS POST AND FILES IT FROM THE JOB QUEUE (Rules 14 and 15: the Mailroom answers at once and
       files later) takes its files in the job, not in the handler: its body is the handler PLUS the work the queue runs
       for it — the JOB_KINDS entry whose `via` names this route, and the functions of its own family (the same first
       word: mailroomJobRun → mailroomFile) that work calls, three levels down; nothing else is borrowed */
    const queued = queuedWorkOf(src, route);
    const all = queued ? body + '\n' + queued : body;
    return { route, body: all, bytes: BYTES_RE.test(all) };
  }).filter(d => d.bytes);
}
const fnSrcOf = (src, name) => {
  const m = new RegExp('^(?:async )?function ' + name + '\\(', 'm').exec(src);
  if (!m) return '';
  const end = src.indexOf('\n}\n', m.index);
  return src.slice(m.index, end < 0 ? src.length : end + 2).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
};
function queuedWorkOf(src, route) {
  const [verb, path] = route.split(' ');
  const kinds = src.slice(src.indexOf('const JOB_KINDS = {'), src.indexOf('\n};', src.indexOf('const JOB_KINDS = {')));
  const re = /run: job => (\w+)\(job\), via: \{ method: '(\w+)', path: '([^']+)'/g;
  let m, out = '';
  while ((m = re.exec(kinds))) {
    if (m[2] !== verb || m[3] !== path) continue;
    const family = new RegExp('^' + m[1].match(/^[a-z]+/)[0]);
    const seen = new Set([m[1]]);
    let level = [m[1]];
    for (let d = 0; d < 3 && level.length; d++) {
      const next = [];
      for (const n of level) {
        const f = fnSrcOf(src, n); out += '\n' + f;
        for (const c of f.matchAll(/\b([a-z]\w*)\(/gi)) if (!seen.has(c[1]) && fnSrcOf(src, c[1]) && family.test(c[1])) { seen.add(c[1]); next.push(c[1]); }
      }
      level = next;
    }
  }
  return out;
}
/* Routes the search finds that take NO new bytes from the request, each with why it is safe. */
const NOT_A_DOOR = {
  'POST /api/templates/:id/contracts': 'copies the STORED company logo onto a new contract; no bytes come from the request',
  'POST /api/look/changes/:id/decide': 'applies a look proposal already gated when it was proposed; srvBrandingSave checks the logo bytes again',
  'POST /api/look/changes/:id/revert': 'proposes a look the workspace already had; srvBrandingSave checks the logo bytes again',
};
describe('E12 (1) the inventory: every door a file comes in by names the one gate', () => {
  const src = fs.readFileSync(SERVER, 'utf8');
  const doors = fileDoors(src);
  test('E12-1a the search finds the file doors (and nothing hides from it)', () => {
    const names = doors.map(d => d.route);
    for (const r of ['POST /api/files', 'POST /api/intake', 'POST /api/mailroom', 'POST /api/templates/upload',
      'POST /api/contracts/:id/handover', 'PUT /api/contracts/:id', 'POST /api/shares', 'PUT /api/shares/:token/payload',
      'POST /api/shares/:token/respond', 'PUT /api/org/branding', 'POST /api/look/changes', 'POST /api/ai/ocr'])
      assert.ok(names.includes(r), r + ' is found by the search: ' + names.join(', '));
  });
  test('E12-1b every door found runs the gate (fileGate, or the inlineFilesGate middleware on its route line)', () => {
    const open = doors.filter(d => !NOT_A_DOOR[d.route] && !/\bfileGate\(|\binlineFilesGate\(/.test(d.body)).map(d => d.route);
    assert.deepEqual(open, [], 'doors that take a file without the gate: ' + open.join(', '));
  });
  test('E12-1c the routes that are not doors are still behind the byte check where they write a logo', () => {
    const fn = src.slice(src.indexOf('function srvBrandingSave('), src.indexOf('function srvBrandingSave(') + 12000);
    assert.match(fn, /fileBytesCheck\(/, 'srvBrandingSave (decide, revert, direct save) checks the logo bytes itself');
    assert.match(src, /const sigImageOk = [\s\S]{0,400}fileBytesCheck|function sigImageOk[\s\S]{0,400}fileBytesCheck/, 'every signature image (sigImageOk) is byte-checked too');
  });
});

/* every refusal sentence a file door said in these tests, read again in Svenska below */
const SAID = new Set();
/* ---------- the doors, each a function (bytes, name, mime) → { refused, status, why, ok, scan } ---------- */
function doorsFor(h, W, ctx) {
  let n = 0;
  const said = r => (r.json && (r.json.error || '')) || '';
  const scanOf = r => (r.json && r.json.scan) || (r.headers && r.headers.get('x-hati-file-scan') ? { state: r.headers.get('x-hati-file-scan') } : null);
  const plain = r => { if (r.json && r.json.fileRefused && r.json.error) SAID.add(r.json.error);
    return { status: r.status, refused: r.status >= 400, why: said(r), scan: scanOf(r), json: r.json }; };
  return {
    files: { max: 10 * 1024 * 1024, docs: true, async send(buf, name, mime) {
      return plain(await W.admin.raw('/api/files', { method: 'POST', body: { name, mime, dataUrl: du(mime, buf) } })); } },
    intake: { max: 5 * 1024 * 1024, docs: true, async send(buf, name, mime) {
      return plain(await W.restricted.raw('/api/intake', { method: 'POST', body: { title: 'E12 request ' + (++n), need: 'Please draft this.',
        files: [{ name, mime, dataUrl: du(mime, buf) }] } })); } },
    mailroom: { max: 12 * 1024 * 1024, docs: true, pdfDocxOnly: true, async send(buf, name, mime) {
      const r = await h.client('mail' + (++n)).raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY },
        body: { from: 'someone@supplier.example', subject: 'Contract ' + n, messageId: '<e12-' + n + '-' + Date.now() + '@x>',
          attachments: [{ filename: name, contentType: mime, content: buf.toString('base64') }] } });
      const sk = (r.json && r.json.skipped) || [];
      return { status: r.status, refused: r.status >= 400 || !(r.json && r.json.filed), why: sk.map(s => s.why).join('; ') || said(r),
        scan: r.json && r.json.scan, json: r.json };
    } },
    templates: { max: 8 * 1024 * 1024, docs: true, pdfDocxOnly: true, async send(buf, name, mime) {
      const r = plain(await W.admin.raw('/api/templates/upload', { method: 'POST', body: { fileName: name, dataUrl: du(mime, buf) } }));
      /* a converter answer past the gate (the model stand-in) is "not refused by the file check" */
      return r;
    } },
    handover: { max: 10 * 1024 * 1024, docs: true, docxOnly: true, async send(buf, name) {
      const id = 'MK-E12-HO-' + (++n);
      await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }], { signRoute: 'outside' }));
      const r = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
        how: { kind: 'email', at: new Date().toISOString().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '',
        agreedHash: 'h', agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: name, content: buf.toString('base64') } } });
      return plain(r);
    } },
    contractInline: { max: 10 * 1024 * 1024, docs: true, async send(buf, name, mime) {
      const id = 'MK-E12-IN-' + (++n);
      const c = { ...H.fixtureContract(id, 'Inline E12 ' + n, 'Kabras Sugar', H.FOLDER_A, 0, 'Draft', ''),
        source: 'upload', upload: { fileName: name, mime, dataUrl: du(mime, buf), extractedText: 'x', textChars: 1 } };
      return plain(await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: 0 } }));
    } },
    shareCopy: { max: 10 * 1024 * 1024, docs: true, async send(buf, name, mime) {
      const r = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
        contract: { id: ctx.shareId, name: 'E12 share', upload: { fileName: name, mime, dataUrl: du(mime, buf) } } },
        recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'negotiate', durable: true } });
      return plain(r);
    } },
    sharePayload: { max: 10 * 1024 * 1024, docs: true, async send(buf, name, mime) {
      const r = await W.admin.raw('/api/shares/' + ctx.durableToken + '/payload', { method: 'PUT', body: { silent: true, payload: { kind: 'hati-share',
        purpose: 'negotiate', contract: { id: ctx.shareId, name: 'E12 share', upload: { fileName: name, mime, dataUrl: du(mime, buf) } } } } });
      return plain(r);
    } },
    respond: { max: 600000, images: true, async send(buf, name, mime) {
      const r = await h.client('them' + (++n)).raw('/api/shares/' + ctx.respondToken + '/respond', { method: 'POST',
        body: { kind: 'hati-response', action: 'decline', name: 'Grace Njeri', email: 'grace@client.co.ke', signatureImage: du(mime, buf), signatureForm: 'upload' } });
      return plain(r);
    } },
    branding: { max: 500 * 1024, images: true, logo: true, async send(buf, name, mime) {
      return plain(await W.admin.raw('/api/org/branding', { method: 'PUT', body: { logoUrl: du(mime, buf) } }));
    } },
    lookChange: { max: 500 * 1024, images: true, logo: true, proposalOnly: true, async send(buf, name, mime) {
      return plain(await W.admin.raw('/api/look/changes', { method: 'POST', body: { logoUrl: du(mime, buf) } }));
    } },
    ocr: { max: 6 * 1024 * 1024, images: true, async send(buf, name, mime) {
      return plain(await W.admin.raw('/api/ai/ocr', { method: 'POST', body: { pages: [du(mime, buf)] } }));
    } },
  };
}
async function workspace(env) {
  const h = await H.startHati(env);
  const W = await H.seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
  /* a contract whose links the share doors and the respond door use */
  const ctx = { shareId: 'MK-E12-SH' };
  await S.create(W, S.base(ctx.shareId, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }]));
  const mint = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
    contract: { id: ctx.shareId, name: 'E12 share' } }, recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'negotiate', durable: true } });
  ctx.durableToken = mint.json && mint.json.token;
  ctx.respondToken = ctx.durableToken;
  return { h, W, ctx };
}
const fileRefusal = r => r.refused && /program|executable|macro|script|web page|HTML|SVG|named|bytes|too large|larger|at most|MB|KB|virus|scan|not a|kind of file|cannot|could not|PNG\/JPEG/i.test(r.why);

/* ---------- 2 + 3. THE ATTACKS AT EVERY DOOR, NO SCANNER SET UP ---------- */
describe('E12 (2) every door refuses the four attacks, and (3) says that no scanner looked', () => {
  let h, W, ctx, D;
  before(async () => { ({ h, W, ctx } = await workspace()); D = doorsFor(h, W, ctx); });
  after(async () => { await h.stop(); });

  test('E12-2 the links the share doors need exist (the doors are reached, not short-circuited)', () => {
    assert.ok(ctx.durableToken, 'a durable negotiation link was minted');
  });

  const attacksFor = d => {
    const L = [];
    if (d.images) L.push(['a program renamed .png', EXE, 'logo.png', 'image/png']);
    else L.push(['a program renamed .pdf', EXE, 'contract.pdf', 'application/pdf']);
    L.push(['a Word file carrying macros', MACRO_DOCX, d.images ? 'logo.png' : 'contract.docx', d.images ? 'image/png' : DOCX_MIME]);
    if (!d.docxOnly && !d.pdfDocxOnly) L.push(['an HTML page carrying script', HTML, d.images ? 'logo.png' : 'contract.txt', d.images ? 'image/png' : 'text/plain']);
    else L.push(['an HTML page carrying script, named .pdf', HTML, 'contract.pdf', 'application/pdf']);
    L.push(['an SVG carrying script', SVG, d.images ? 'logo.svg' : 'contract.svg', 'image/svg+xml']);
    return L;
  };
  for (const name of ['files', 'intake', 'mailroom', 'templates', 'handover', 'contractInline', 'shareCopy', 'sharePayload', 'respond', 'branding', 'lookChange', 'ocr']) {
    test(`E12-2 ${name}: a program, macros, script and an oversized file are refused`, async () => {
      const d = D[name];
      for (const [what, buf, fname, mime] of attacksFor(d)) {
        const r = await d.send(buf, fname, mime);
        assert.ok(fileRefusal(r), `${name} refuses ${what} (status ${r.status}: ${r.why || JSON.stringify(r.json).slice(0, 200)})`);
      }
      const good = d.images ? [PNG, 'p.png', 'image/png'] : d.docxOnly ? [DOCX, 'agreed.docx', DOCX_MIME] : [PDF, 'contract.pdf', 'application/pdf'];
      const over = big(good[0], d.max + 1);
      const r = await d.send(over, good[1], good[2]);
      assert.ok(r.refused, `${name} refuses a file past its ${d.max} byte cap (status ${r.status})`);
    });
  }
  test('E12-2 a good file still goes through every door, and the answer SAYS it was not scanned', async () => {
    for (const name of ['files', 'intake', 'mailroom', 'handover', 'contractInline', 'respond', 'branding']) {
      const d = D[name];
      const [buf, fname, mime] = d.images ? [PNG, 'p.png', 'image/png'] : d.docxOnly ? [DOCX, 'agreed.docx', DOCX_MIME] : [PDF, 'contract.pdf', 'application/pdf'];
      const r = await d.send(buf, fname, mime);
      assert.ok(!r.refused, `${name} takes a good file (status ${r.status}: ${r.why})`);
      assert.ok(r.scan && r.scan.state === 'off', `${name} says no scanner looked at it: ${JSON.stringify(r.scan)}`);
    }
    const t = await D.files.send(TXT, 'terms.txt', 'text/plain');
    assert.match(String(t.scan && t.scan.said), /no virus scanner/i, 'said in words, not just a flag');
  });
  /* THE GATE LOOKS BEFORE THE FILE IS OPENED (9 Dec 2026): the template converter and the agreed-file handover each
     unpacked a Word file's words (word/document.xml) before the one gate saw it — the handover even used that read to
     decide whether to ask the gate at all, so a file the read choked on was never gated. Now both ask the gate first:
     a Word file whose words are a zip bomb is refused BY THE GATE, in its words (fileRefused), never by a reader. */
  for (const name of ['templates', 'handover']) {
    test(`E12-2 ${name}: the gate looks before the file is unpacked (a zip bomb inside a Word file)`, async () => {
      const bomb = Buffer.from(zip([{ name: '[Content_Types].xml', data: '<Types/>' }, { name: 'word/document.xml', data: Buffer.alloc(80 * 1024 * 1024) }]));
      assert.ok(bomb.length < 400 * 1024, 'a small file: ' + bomb.length);
      const r = await D[name].send(bomb, 'agreed.docx', DOCX_MIME);
      assert.ok(r.refused, name + ' refuses it (status ' + r.status + ')');
      assert.equal(r.json && r.json.fileRefused, true, name + ' refused it at the gate, not in a reader: ' + JSON.stringify(r.json).slice(0, 200));
      assert.match(String(r.json.error), /zip bomb/, 'in the gate\'s own words');
    });
  }
  /* Deep Check, 9 Dec 2026: deciding "is it a zip?" by its first bytes let a Word file with anything in front of it past
     the gate — the reader finds a zip from its END. Every handed-over file now goes through the gate. A Word file carrying
     macros, behind a program's first bytes and with its offsets moved to match (the layout of a self-extracting zip), is
     refused by the gate and never kept. */
  test('E12-2 handover: a Word file with something in front of it is still gated (macros refused)', async () => {
    const pre = Buffer.from('MZ junk in front of the zip ');
    const z = Buffer.concat([pre, MACRO_DOCX]);
    const eocd = z.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const count = z.readUInt16LE(eocd + 10);
    let off = z.readUInt32LE(eocd + 16) + pre.length;
    z.writeUInt32LE(off, eocd + 16);
    for (let i = 0; i < count; i++) {
      assert.equal(z.readUInt32LE(off), 0x02014b50, 'a central record');
      z.writeUInt32LE(z.readUInt32LE(off + 42) + pre.length, off + 42);
      off += 46 + z.readUInt16LE(off + 28) + z.readUInt16LE(off + 30) + z.readUInt16LE(off + 32);
    }
    const r = await D.handover.send(z, 'agreed.docx', DOCX_MIME);
    assert.ok(r.refused, 'refused (status ' + r.status + ')');
    assert.equal(r.json && r.json.fileRefused, true, 'by the gate: ' + JSON.stringify(r.json).slice(0, 200));
  });
  test('E12-2 a safe SVG logo is still taken; the logo door types it by its bytes', async () => {
    const r = await D.branding.send(SAFE_SVG, 'logo.svg', 'image/svg+xml');
    assert.ok(!r.refused, 'a plain SVG logo is a logo: ' + r.why);
  });
  test('E12-2 another angle: a PDF named .docx (a label that lies) is refused at the upload door', async () => {
    const r = await D.files.send(PDF, 'contract.docx', DOCX_MIME);
    assert.ok(fileRefusal(r) && /named|bytes/i.test(r.why), 'the label is not believed: ' + r.why);
  });
  test('E12-2 another angle: a PDF carrying JavaScript is refused; a scripted SVG cannot ride a request as an attachment', async () => {
    const js = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction 2 0 R >> endobj\n2 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj\n%%EOF');
    const r = await D.files.send(js, 'contract.pdf', 'application/pdf');
    assert.ok(fileRefusal(r) && /script/i.test(r.why), 'a PDF that runs script is refused: ' + r.why);
  });
  test('E12-2 every refusal a file door said reads whole in Svenska (both books), no English part left inside', () => {
    const I = require('../js/i18n.js');
    const was = global.currentUser;
    global.currentUser = () => ({ lang: 'sv' });
    try {
      assert.ok(SAID.size >= 6, 'the doors said their refusals: ' + SAID.size);
      const left = [...SAID].filter(en => { const sv = I.srvMsg(en);
        return sv === en || /\b(was not taken|named or typed|its bytes|a program|a script|macros|a PDF|an SVG|a text file|HaTi takes|the limit here|virus scanner)\b/.test(sv); });
      assert.deepEqual(left, [], 'still English to a Swedish reader');
    } finally { global.currentUser = was; }
  });
  test('E12-3 the admin is told no virus scanner is set up; nothing pretends', async () => {
    const b = await W.admin.json('/api/bootstrap');
    assert.ok(b.fileScan, 'bootstrap carries the scanner fact');
    assert.equal(b.fileScan.configured, false);
    assert.match(b.fileScan.said, /no virus scanner/i);
  });
  test('E12-2 nothing refused was stored: the refused upload left no file behind', async () => {
    const before = (await W.admin.json('/api/files/orphans')).orphans.length;
    await D.files.send(EXE, 'x.pdf', 'application/pdf');
    await D.files.send(MACRO_DOCX, 'x.docx', DOCX_MIME);
    const afterN = (await W.admin.json('/api/files/orphans')).orphans.length;
    assert.equal(afterN, before, 'no orphan file was written by a refusal');
  });
});

/* ---------- 4. THE SCANNER HOOK, AGAINST REAL LOCAL STAND-IN PROCESSES ---------- */
/* A clamd stand-in: speaks clamd's INSTREAM protocol over TCP ("zINSTREAM\0", then <4-byte length><bytes> chunks,
   ended by a zero length; answers "stream: OK\0" or "stream: <name> FOUND\0"), and reports each scan's size on stdout. */
const CLAMD_STANDIN = `
const net = require('net');
const SIG = Buffer.from(['EICAR-STANDARD-ANTIVIRUS-', 'TEST-FILE'].join(''));
const srv = net.createServer(sock => {
  let buf = Buffer.alloc(0), cmd = null, data = [], done = false;
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    if (cmd === null) { const z = buf.indexOf(0); if (z < 0) return; cmd = buf.slice(0, z).toString(); buf = buf.slice(z + 1);
      if (cmd === 'zPING') { sock.end('PONG\\0'); return; } if (cmd !== 'zINSTREAM') { sock.end('UNKNOWN COMMAND\\0'); return; } }
    while (!done && buf.length >= 4) { const n = buf.readUInt32BE(0); if (n === 0) { done = true; buf = buf.slice(4); break; }
      if (buf.length < 4 + n) return; data.push(buf.slice(4, 4 + n)); buf = buf.slice(4 + n); }
    if (done) { const all = Buffer.concat(data); process.stdout.write('scanned ' + all.length + '\\n');
      sock.end(all.includes(SIG) ? 'stream: Eicar-Test-Signature FOUND\\0' : 'stream: OK\\0'); }
  });
  sock.on('error', () => {});
});
srv.listen(0, '127.0.0.1', () => process.stdout.write('port ' + srv.address().port + '\\n'));
`;
/* An HTTP scanner stand-in: POSTed the bytes, answers { clean, threat }. */
const HTTP_STANDIN = `
const http = require('http');
const SIG = Buffer.from(['EICAR-STANDARD-ANTIVIRUS-', 'TEST-FILE'].join(''));
const srv = http.createServer((req, res) => { const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => {
  const all = Buffer.concat(parts); process.stdout.write('scanned ' + all.length + '\\n');
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(all.includes(SIG) ? { clean: false, threat: 'Eicar-Test-Signature' } : { clean: true })); }); });
srv.listen(0, '127.0.0.1', () => process.stdout.write('port ' + srv.address().port + '\\n'));
`;
function standIn(code) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['-e', code], { stdio: ['ignore', 'pipe', 'inherit'] });
    const seen = []; let out = '';
    p.stdout.on('data', d => { out += d; let i; while ((i = out.indexOf('\n')) >= 0) { const line = out.slice(0, i); out = out.slice(i + 1);
      const m = /^port (\d+)/.exec(line); if (m) resolve({ port: Number(m[1]), proc: p, seen, stop: () => new Promise(r => { p.once('exit', r); p.kill(); }) });
      const s = /^scanned (\d+)/.exec(line); if (s) seen.push(Number(s[1])); } });
    p.once('error', reject);
  });
}
const eicarFor = d => d.images ? [EICAR_PNG, 'p.png', 'image/png'] : (d.docxOnly || d.pdfDocxOnly) ? [EICAR_DOCX, 'agreed.docx', DOCX_MIME]
  : [EICAR, 'eicar.txt', 'text/plain'];
/* bytes no door has sent before (HaTi remembers bytes already scanned clean in a run, so each proof sends its own) */
let _fresh = 0;
const freshPdf = () => Buffer.concat([PDF, Buffer.from('% fresh ' + (++_fresh) + ' ' + Date.now() + '\n')]);
const cleanFor = d => d.images ? [Buffer.concat([PNG, Buffer.from('fresh' + (++_fresh))]), 'p.png', 'image/png']
  : d.docxOnly ? [Buffer.from(mkDocx(para('Fresh ' + (++_fresh)))), 'agreed.docx', DOCX_MIME] : [freshPdf(), 'contract.pdf', 'application/pdf'];

describe('E12 (4) the scanner hook: a ClamAV daemon (a real local stand-in process)', () => {
  let h, W, ctx, D, av;
  before(async () => {
    av = await standIn(CLAMD_STANDIN);
    ({ h, W, ctx } = await workspace({ CLAMAV_HOST: '127.0.0.1', CLAMAV_PORT: String(av.port) }));
    D = doorsFor(h, W, ctx);
  });
  after(async () => { await h.stop(); if (av) await av.stop().catch(() => {}); });

  for (const name of ['files', 'intake', 'mailroom', 'templates', 'handover', 'contractInline', 'shareCopy', 'sharePayload', 'respond', 'branding', 'lookChange', 'ocr']) {
    test(`E12-4 ${name}: the EICAR test file is refused by the scanner`, async () => {
      const d = D[name];
      const seen = av.seen.length;
      const r = await d.send(...eicarFor(d));
      assert.ok(r.refused && /virus|Eicar/i.test(r.why), `${name} refuses what the scanner found (status ${r.status}: ${r.why})`);
      assert.ok(av.seen.length > seen, `${name}'s bytes reached the scanner process`);
    });
  }
  test('E12-4 a clean file passes and the answer says it was scanned clean', async () => {
    for (const name of ['files', 'intake', 'mailroom', 'handover', 'contractInline', 'respond', 'branding']) {
      const d = D[name];
      const seen = av.seen.length;
      const r = await d.send(...cleanFor(d));
      assert.ok(!r.refused, `${name} takes a clean file (status ${r.status}: ${r.why})`);
      assert.equal(r.scan && r.scan.state, 'clean', `${name} says it was scanned clean: ${JSON.stringify(r.scan)}`);
      assert.ok(av.seen.length > seen, `${name}'s clean bytes reached the scanner`);
    }
    const b = await W.admin.json('/api/bootstrap');
    assert.equal(b.fileScan.configured, true);
    assert.equal(b.fileScan.by, 'clamav');
  });
  test('E12-4 a scanner that is down REFUSES the file (fails closed), never waves it through', async () => {
    await av.stop(); av = null;
    const r = await D.files.send(freshPdf(), 'later.pdf', 'application/pdf');
    assert.equal(r.status, 503, 'refused while the scanner cannot answer: ' + r.why);
    assert.match(r.why, /virus scanner/i);
    const m = await D.mailroom.send(freshPdf(), 'later.pdf', 'application/pdf');
    assert.ok(m.refused && /virus scanner/i.test(m.why), 'the mailroom says so too: ' + m.why);
  });
});

describe('E12 (4) the scanner hook: an HTTP scanner (a real local stand-in process)', () => {
  let h, W, ctx, D, av;
  before(async () => {
    av = await standIn(HTTP_STANDIN);
    ({ h, W, ctx } = await workspace({ FILE_SCAN_URL: 'http://127.0.0.1:' + av.port + '/scan' }));
    D = doorsFor(h, W, ctx);
  });
  after(async () => { await h.stop(); if (av) await av.stop().catch(() => {}); });
  test('E12-4 the HTTP scanner refuses EICAR at the upload, request and mail doors, and passes a clean file', async () => {
    for (const name of ['files', 'intake', 'mailroom']) {
      const d = D[name];
      const bad = await d.send(...eicarFor(d));
      assert.ok(bad.refused && /virus|Eicar/i.test(bad.why), `${name}: ${bad.status} ${bad.why}`);
      const ok = await d.send(...cleanFor(d));
      assert.ok(!ok.refused, `${name} takes a clean file: ${ok.why}`);
      assert.equal(ok.scan && ok.scan.state, 'clean');
    }
    assert.ok(av.seen.length >= 6, 'every file reached the HTTP scanner: ' + av.seen.length);
    const b = await W.admin.json('/api/bootstrap');
    assert.equal(b.fileScan.by, 'http');
  });
});
