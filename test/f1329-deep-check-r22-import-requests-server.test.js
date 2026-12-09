'use strict';
/* f1329 — DEEP CHECK ROUND 22: IMPORT AND REQUESTS, ON THE SERVER (found 30 Nov 2026, auto pilot). Each test here
   failed on the code the round started from (origin/main ca0b2730b); the round's fixes turn them green.
   R22-4 a request's attachments sat outside the storage ceiling (never counted, never refused), and an empty file
         (0 bytes) was stored as an attachment.
   R22-5 the Mailroom judged a file by the type the mail said, not its bytes: an old .doc (which every other door
         refuses) was filed as a contract nobody can read; bytes that are no PDF were filed because the mail called
         them one; a real PDF the mail called "octet-stream" was turned away as "not a document HaTi reads".
   R22-6 the Mailroom took the first ten attachments and dropped the rest in silence.
   R22-7 a request could be marked drafted (or done) naming a contract that does not exist, or one the editor cannot
         open — and the person who asked was mailed that it was drafted, with a link to it.
   R22-8 (server half) the Mailroom rewrote a file's name: "Non-Disclosure_Agreement.pdf" filed as
         "Non Disclosure Agreement", against the one name reader (fileTitleOf keeps the hyphen).
   R22-10 the "new request" mail to the people who draft cut the asker's paragraph at 1,200 characters and said
         nothing — the end of what they asked simply stopped. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

const KEY = 'k'.repeat(32);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF').toString('base64');
const OLE = Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1, 1, 2, 3, 4, 5, 6, 7, 8]).toString('base64');
const HTMLB = Buffer.from('<html><script>alert(1)</script></html>').toString('base64');

describe('f1329 round 22: a request\'s attachments', () => {
  let h, W;
  before(async () => {
    h = await H.startHati({ STORAGE_MAX_MB: '0.002' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R22-4a a request\'s attachment is held to the same storage ceiling as every other file', async () => {
    const big = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.4 ' + 'x'.repeat(4000)).toString('base64');
    const pf = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'big.pdf', mime: 'application/pdf', dataUrl: big } });
    assert.equal(pf.status, 413, 'the file store refuses it: storage is full');
    const r = await W.restricted.raw('/api/intake', { method: 'POST', body: { title: 'Big file R22', need: 'Please draft this.',
      files: [{ name: 'big.pdf', mime: 'application/pdf', dataUrl: big }] } });
    assert.equal(r.status, 413, 'the same bytes on a request are refused too (got ' + r.status + ')');
  });

  test('R22-4b an empty file is not stored as an attachment', async () => {
    const r = await W.restricted.raw('/api/intake', { method: 'POST', body: { title: 'Empty file R22', need: 'Please draft this.',
      files: [{ name: 'empty.pdf', mime: 'application/pdf', dataUrl: 'data:application/pdf;base64,' }] } });
    assert.equal(r.status, 400, 'an empty file is refused in words (got ' + r.status + ')');
  });
});

describe('f1329 round 22: the Mailroom', () => {
  let h, W;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
  });
  after(async () => { await h.stop(); });
  const post = attachments => h.client('mail').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY },
    body: { from: 'someone@supplier.example', subject: 'Contract', attachments } });

  test('R22-5a an old .doc is refused in words, as every other door refuses it', async () => {
    const r = await post([{ filename: 'old.doc', contentType: 'application/msword', content: OLE }]);
    assert.equal(r.status, 200);
    assert.equal(r.json.filed, 0, 'nothing filed');
    assert.equal((r.json.skipped || []).length, 1, 'and it is said');
  });

  test('R22-5b bytes that are no PDF are not filed because the mail called them one', async () => {
    const r = await post([{ filename: 'page.pdf', contentType: 'application/pdf', content: HTMLB }]);
    assert.equal(r.json.filed, 0, 'nothing filed');
    assert.equal((r.json.skipped || []).length, 1);
  });

  test('R22-5c a real PDF is read as one, whatever the mail calls it', async () => {
    const r = await post([{ filename: 'contract.pdf', contentType: 'application/octet-stream', content: PDF }]);
    assert.equal(r.json.filed, 1, JSON.stringify(r.json));
    const c = await W.admin.json('/api/contracts/' + r.json.ids[0]);
    assert.equal((c.contract || c).upload.mime, 'application/pdf', 'stored under the type its bytes are');
  });

  test('R22-6 an attachment past the tenth is said, never dropped in silence', async () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ filename: 'c' + i + '.pdf', contentType: 'application/pdf', content: PDF }));
    const r = await post(many);
    assert.equal(r.json.filed, 10);
    assert.equal((r.json.skipped || []).length, 1, 'the eleventh is named in what was skipped: ' + JSON.stringify(r.json.skipped));
  });

  test('R22-8 the name comes off the file by the one reader: a hyphen is kept', async () => {
    const r = await post([{ filename: 'Non-Disclosure_Agreement.pdf', contentType: 'application/pdf', content: PDF }]);
    const c = await W.admin.json('/api/contracts/' + r.json.ids[0]);
    assert.equal((c.contract || c).name, 'Non-Disclosure Agreement');
  });
});

describe('f1329 round 22: a drafted request names a real contract the editor may open', () => {
  let h, W;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R22-7a a contract that does not exist is refused', async () => {
    const r = await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Ghost R22', need: 'x' } });
    const res = await W.admin.raw('/api/intake/' + r.request.id, { method: 'PATCH', body: { status: 'drafted', contractId: 'MK-NOWHERE-9' } });
    assert.ok(res.status >= 400, 'refused (got ' + res.status + ')');
  });

  test('R22-7b a contract in a stream the editor cannot open is refused', async () => {
    await H.plantContract(h, W.admin, H.fixtureContract('MK-R22-B', 'Stream B draft R22', 'Navira Supermarkets', H.FOLDER_B, 0, 'Draft', ''));
    const r = await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Other stream R22', need: 'x' } });
    const res = await W.restricted.raw('/api/intake/' + r.request.id, { method: 'PATCH', body: { status: 'drafted', contractId: 'MK-R22-B' } });
    assert.ok(res.status >= 400, 'refused (got ' + res.status + ')');
  });
});

describe('f1329 round 22: the new-request mail says where it cut', () => {
  let h, W;
  before(async () => {
    h = await H.startHatiWithMail();
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R22-10 a long paragraph is cut with a mark, never in silence', async () => {
    h.mail.reset();
    const need = 'We need a supply agreement for the new line. '.repeat(60) + 'THE LAST WORDS.';
    await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'Long ask R22', need } });
    const end = Date.now() + 3000;
    const got = () => h.mail.sent.filter(m => /Long ask R22/.test(String(m.subject)));
    while (Date.now() < end && !got().length) await new Promise(r => setTimeout(r, 25));
    const m = got()[0];
    assert.ok(m, 'a mail went');
    const body = String(m.text || m.body || '');
    assert.ok(!body.includes('THE LAST WORDS.'), 'the paragraph is cut');
    assert.ok(/\u2026/.test(body), 'and the cut is marked');
  });
});
