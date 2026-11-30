'use strict';
/* f1325 — DEEP CHECK ROUND 20, FRESH EYES (separate reviewer, 30 Nov 2026): upload and reading the paper. Each test here
   failed on the code the review started from (origin/main 4c5df463a).
   FE20-1 an uploaded file's NAME was put into the page as markup in six places (the "cannot preview" card, the full-
          screen reader's head, the outside-signed record's card, the print/PDF's lines, the upload pop-up's refusal),
          so a file named <img src=x onerror=…>.pdf ran its script as HaTi for whoever opened it.
   FE20-2 the file was shown under the type it came with: a dropped .html (or .svg) opened in the reader as a live web
          page belonging to HaTi's own address.
   FE20-3 the readers that only READ a stored body (find its blanks, its clauses, its text) put it into a live element
          of the page — against the inert-parsing rule richdoc.js and clausemodel.js keep — so script in a saved body
          ran on reading. The server keeps a body as saved; every reader now parses inertly (htmlHost).
   FE20-4 a file named only ".pdf" filed a contract with no name.
   FE20-5 opening the signed copy filed on the outside route handed the reader an object, not its address: an empty
          frame. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BAD = '<img src=x onerror=alert(1)>';

function upload(over = {}){
  return { id: 'MK-FE20', name: 'Cold store lease', counterparty: 'Nordfrakt AB', folder: 'proc', value: 0,
    valueType: 'estimated', status: 'Under Review', template: null, source: 'upload', expiry: null, hash: null,
    signedAt: null, compliance: {}, fields: {}, scan: null, signatures: [], rounds: [], audit: [], changes: [],
    obligations: [], comments: [], versions: [],
    upload: { fileName: BAD + '.bin', mime: 'application/octet-stream', size: 400, extractedText: '', textSource: 'none',
      fileHash: 'abc', dataUrl: 'data:application/octet-stream;base64,' + Buffer.from('x').toString('base64') },
    ...over };
}
const stage = (o = {}) => {
  const w = buildWorld({ contractView: true, ...o });
  w.win.ocrBannerHtml = () => '';
  w.win.toast = () => {}; w.win.persist = () => {}; w.win.renderWorkspace = () => {};
  w.win.EXTRACT_MAX_CHARS = 200000;
  return w;
};

test('FE20-1 a file\'s name is words on every face, never markup', () => {
  const w = stage();
  const card = w.win.uploadDocBody(upload());
  assert.ok(!card.includes(BAD), 'the "cannot preview" card says the name as words');
  if (typeof w.win.statusChip !== 'function') w.win.statusChip = () => '';
  const rec = w.win.externalExecutionBlock(upload({ upload: { ...upload().upload, fileHash: BAD } }));
  assert.ok(!rec.includes(BAD), 'the outside-signed record\'s card: name and fingerprint as words');
  w.win.openDocReader('blob:x', BAD + '.pdf', 'application/pdf');
  const rd = w.win.document.getElementById('doc-reader');
  assert.ok(rd && !rd.querySelector('img[onerror]'), 'the full-screen reader\'s head says the name as words');
  /* the print and the pop-up's refusal (portal.js is not in the world): no file name goes in unescaped */
  const P = read('js/views/portal.js'), C = read('js/views/contract.js');
  assert.doesNotMatch(P, /\$\{u\.fileName\|\|/, 'portal.js: every file name escaped');
  assert.doesNotMatch(C, /\$\{u\.fileName\|\|/, 'contract.js: every file name escaped');
  assert.match(P, /\$\{esc\(i18t\('po_external_received'/, 'the counterparty read off the file is escaped in the print');
  assert.match(C, /line-height:1\.55">\$\{esc\(msg\)\}<\/div>/, 'the upload pop-up\'s refusal (it names the file) as words');
});

test('FE20-2 a file is shown under a safe type: a web page is plain text, anything unknown only downloads', () => {
  const w = stage();
  const made = [];
  w.win.URL.createObjectURL = b => { made.push(b.type); return 'blob:t' + made.length; };
  const at = mime => w.win.docFileUrl(upload({ id: 'MK-' + mime, upload: { ...upload().upload, mime, fileHash: mime } }));
  for (const [mime, want] of [['text/html', 'text/plain;charset=utf-8'], ['image/svg+xml', 'application/octet-stream'],
    ['application/xhtml+xml', 'application/octet-stream'], ['application/pdf', 'application/pdf'], ['image/png', 'image/png'],
    ['text/plain', 'text/plain;charset=utf-8']]){
    made.length = 0; at(mime);
    assert.equal(made[0], want, mime + ' is shown as ' + want);
  }
});

test('FE20-3 a reader of a stored body never parses it in a live element of the page', () => {
  const w = buildWorld({ contractView: true, blanks: true, playbook: true });
  const live = [];
  const P = w.win.Element.prototype, d = Object.getOwnPropertyDescriptor(P, 'innerHTML');
  Object.defineProperty(P, 'innerHTML', { configurable: true, get: d.get,
    set(v){ if (this.ownerDocument === w.win.document && String(v).includes('onerror')) live.push(String(v).slice(0, 60)); return d.set.call(this, v); } });
  const body = '<p>1. Term ' + BAD + ' The term is [Insert term].</p>';
  w.win.htmlToStructuredText(body);
  w.win.upNodesFrom(body, true);
  try { w.win.docBodyCarriesTop(body, upload()); } catch (_){ /* a reading that cannot place it is fine; it parsed first */ }
  assert.deepEqual(live, [], 'no stored body parsed live');
  /* and every reader named in the fix parses through the one inert host */
  const sites = { 'js/blanks.js': 1, 'js/uploadblanks.js': 1, 'js/versioning.js': 1, 'js/redline.js': 1, 'js/paperdesk.js': 4,
    'js/views/contract.js': 2, 'js/views/library.js': 2, 'js/wizard.js': 1, 'js/views/newstandard.js': 1, 'js/negotiation.js': 2,
    'js/playbook.js': 4, 'js/core.js': 1 };
  for (const [f, n] of Object.entries(sites))
    assert.ok((read(f).match(/typeof htmlHost === 'function' \? htmlHost\(/g) || []).length >= n, f + ' reads through htmlHost');
  assert.match(read('js/richdoc.js'), /function htmlHost\(html\)\{ return _parseInert\(html\); \}/);
});

test('FE20-4 a file named only ".pdf" files a contract with a name, both hosts; the mailroom still names it by its subject', () => {
  const C = read('js/core.js');
  const i = C.indexOf('function fileTitleOf('), j = C.indexOf('\n}', i) + 2;
  const fileTitleOf = new Function(C.slice(i, j) + '; return fileTitleOf;')();
  assert.equal(fileTitleOf('.pdf'), '.pdf');
  assert.equal(fileTitleOf('Courier_Services_Agreement.docx'), 'Courier Services Agreement', 'an ordinary name unchanged');
  const S = read('server/server.js');
  const a = S.indexOf('function srvFileTitleOf('), b = S.indexOf('\nfunction mailroomName(');
  const e = S.indexOf('\n}', b) + 2;
  const fns = new Function(S.slice(a, e) + '; return { srvFileTitleOf, mailroomName };')();
  assert.equal(fns.srvFileTitleOf('.pdf'), '.pdf');
  assert.equal(fns.mailroomName('.pdf', 'Fwd: Supply agreement'), 'Supply agreement', 'the subject names a bare ".pdf"');
  assert.equal(fns.mailroomName('Supply_terms.pdf', 'x'), 'Supply terms');
});

test('FE20-5 the outside route\'s signed copy opens in the reader by its address', async () => {
  const w = stage();
  const got = [];
  w.win.api = async () => ({ dataUrl: 'data:application/pdf;base64,JVBERg==', mime: 'application/pdf', name: 'signed.pdf' });
  w.win.openDocReader = (...a) => got.push(a);
  await w.win.outsideOpenFile('f_1', 'Signed copy.pdf');
  assert.equal(got.length, 1);
  assert.equal(typeof got[0][0], 'string', 'the address, not an object');
  assert.equal(got[0][1], 'Signed copy.pdf');
  assert.equal(got[0][2], 'application/pdf');
});
