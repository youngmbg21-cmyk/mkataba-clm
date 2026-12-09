/* DEEP CHECK ROUND 22, FRESH EYES (separate reviewer, 30 Nov 2026) — Import, the Mailroom and Requests.
   Run: node --test --test-reporter=spec test/f1331-deep-check-r22-fresh-eyes.test.js
   Each test was red on origin/main 973e3cbca:
   FE22-1 the Mailroom's own body allowance (32 MB) was dead: the app-wide 15 MB reader refused a forwarded email first,
          whole, so an attachment under the Mailroom's said 12 MB limit, or one over it, never reached the per-file words;
   FE22-2 the importer's reader (POST /api/import/read) re-read any import at any time — one already read, with words
          that are not its file's, and a seed carrying any key onto the record;
   FE22-3 GET /api/import/queue answered every batch to anybody signed in, a Viewer included;
   FE22-4 GET /api/intake cut the newest 300 requests across the whole workspace BEFORE asking who may see them, so a
          person's own request vanished from their list, unsaid;
   FE22-5 the lane's "drafted for you" mail cut the request's words at 1,200 characters, mid-word and unmarked;
   FE22-6 the manifest's per-value problems (bad dates, bad values) and their panel were English only. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startHatiWithMail, seedWorkspace, plantRecord, FOLDER_A, FOLDER_B } = require('./helpers');
const pause = ms => new Promise(r => setTimeout(r, ms));
const FILE_WORDS = ('This supply agreement between Highland Corporate Ltd and Kalimo Sugar covers deliveries of raw sugar to the '
  + 'Nairobi plant. Invoices are payable within thirty days of delivery. ').repeat(5);
const OTHER_WORDS = ('These are words typed in a browser that are not the words of any file this import holds, and the '
  + 'reader must not be made to read them as the contract. ').repeat(5);
const anImport = (id, over = {}) => ({ id, name: 'Imported supply agreement', counterparty: '', folder: FOLDER_A, status: 'Signed',
  value: 0, valueType: 'none', template: null, source: 'upload', expiry: null, fields: {}, metadata: {}, comments: [], signatures: [],
  obligations: [], rounds: [], audit: [], hash: 'MIGRATED',
  upload: { fileName: 'supply.pdf', mime: 'application/pdf', extractedText: FILE_WORDS, textChars: FILE_WORDS.length },
  migration: { batch: 'B-FE22', needsReview: true, reading: 'queued' }, ...over });

let h, W, viewer;
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { approvalRules: [] });
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'vera@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  assert.ok(made.user && made.user.id);
  viewer = h.client('vera@example.co.ke');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'vera@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
});
after(async () => { await h.stop(); });

describe('FE22-1 the Mailroom takes what it says it takes', () => {
  const KEY = 'k'.repeat(32);
  const pdf = n => { const b = Buffer.alloc(n, 0x20); b.write('%PDF-1.4\n', 0, 'latin1'); return b.toString('base64'); };
  const post = files => h.client('mailer').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY },
    body: { from: 'clerk@supplier.example', subject: 'Signed agreement', attachments: files } });
  before(async () => { await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, plainKey: true } } }); });
  test('an 11.5 MB PDF (under the 12 MB a file may be) is filed, not refused whole by the app-wide reader', async () => {
    const r = await post([{ filename: 'big-agreement.pdf', content: pdf(Math.round(11.5 * 1024 * 1024)) }]);
    assert.equal(r.status, 200, 'the email reaches the Mailroom: ' + r.text.slice(0, 160));
    assert.equal(r.json.filed, 1);
  });
  test('a 13 MB PDF is skipped with the Mailroom\'s own words, and the email is still answered', async () => {
    const r = await post([{ filename: 'too-big.pdf', content: pdf(13 * 1024 * 1024) }]);
    assert.equal(r.status, 200, 'answered, not a bare 413: ' + r.text.slice(0, 160));
    assert.equal(r.json.filed, 0);
    assert.match(String((r.json.skipped[0] || {}).why), /over 12 MB/);
  });
});

describe('FE22-2 the importer\'s reader reads an import once, its own file\'s words, and a clean seed', () => {
  test('an import already read is not queued again (it would rewrite a sealed record\'s details)', async () => {
    await plantRecord(h, anImport('MK-FE1', { migration: { batch: 'B-FE22', needsReview: true, reading: null, readAt: '2026-11-01T10:00:00Z' } }));
    const q = await W.unrestricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-FE1', text: FILE_WORDS,
      seed: { value: 9999999, expiryDate: '2099-01-01' } }] } });
    assert.deepEqual(q.queued, [], 'read once: the reading is an import\'s first filing only');
  });
  test('words that are not the file\'s are not read as the contract', async () => {
    await plantRecord(h, anImport('MK-FE2'));
    const q = await W.unrestricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-FE2', text: OTHER_WORDS }] } });
    assert.deepEqual(q.queued, []);
  });
  test('the file\'s own words are read; a seed key no manifest carries never lands on the record', async () => {
    await plantRecord(h, anImport('MK-FE3'));
    const q = await W.unrestricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-FE3', batch: 'B-FE22',
      text: FILE_WORDS.slice(0, 300) + '\n\n[... 100 characters omitted ...]\n\n' + FILE_WORDS.slice(400), seed: { counterparty: 'Kalimo Sugar', zzRogue: 'x'.repeat(50) } }] } });
    assert.deepEqual(q.queued, ['MK-FE3']);
    let row = null;
    for (let i = 0; i < 100; i++) { const x = await W.unrestricted.raw('/api/contracts/MK-FE3'); if (x.status === 200 && x.json.migration && x.json.migration.readAt) { row = x.json; break; } await pause(80); }
    assert.ok(row, 'read');
    assert.ok(!('zzRogue' in (row.metadata || {})), 'only the manifest\'s own keys are taken from a seed');
    assert.equal(row.metadata.counterparty, 'Kalimo Sugar');
  });
});

describe('FE22-3 the import queue is the importer\'s own', () => {
  test('a Viewer is refused, and an editor sees only the batches they started', async () => {
    const v = await viewer.raw('/api/import/queue');
    assert.equal(v.status, 403, 'a Viewer cannot import, and is told nothing of anyone\'s imports');
    const r = await W.restricted.json('/api/import/queue');
    assert.ok(!(r.rows || []).some(x => x.batch === 'B-FE22'), 'another person\'s batch is not listed');
    const mine = await W.unrestricted.json('/api/import/queue');
    assert.ok((mine.rows || []).some(x => x.batch === 'B-FE22'), 'the person who started it sees it');
  });
});

describe('FE22-4 a person\'s own request is always on their list', () => {
  test('300 newer requests in a stream they cannot see do not push theirs off', async () => {
    const mine = await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'An NDA for the site visit', need: 'A standard NDA please.', folder: FOLDER_A } });
    const id = mine.request.id;
    const sqlite = require('node:sqlite');
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      d.exec('PRAGMA busy_timeout = 5000');
      const ins = d.prepare("INSERT INTO intake_requests (id,title,need,counterparty,folder,status,by_id,by_name,created_at) VALUES (?,?,?,?,?,'open',?,?,?)");
      const t0 = Date.now() + 60000;
      for (let i = 0; i < 305; i++) ins.run('REQ-Z' + i, 'Sales ask ' + i, 'Please draft.', '', FOLDER_B, 'someone-else', 'Someone', new Date(t0 + i * 1000).toISOString());
    } finally { d.close(); }
    const list = await W.restricted.json('/api/intake');
    assert.ok(list.requests.some(r => r.id === id), 'their own request is still listed');
    const all = await W.admin.json('/api/intake');
    assert.ok(all.requests.length >= 306, 'an admin\'s list is not silently cut at 300: ' + all.requests.length);
  });
});

describe('FE22-5 the lane\'s mail marks where it cuts the request', () => {
  test('a long request is quoted to a word, with the cut marked', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [], intakeLanes: [{ id: 'lfe', on: true, name: 'Routine NDA',
      template: 'ND', words: 'nda', knownOnly: false }] } });
    h.mail.reset();
    const need = ('We need a standard nda for the warehouse visitors this quarter, covering photographs and samples. ').repeat(20);
    const r = await W.novalues.json('/api/intake', { method: 'POST', body: { title: 'NDA for the warehouse', need, folder: FOLDER_B } });
    assert.equal(r.request.status, 'drafted', 'the lane drafted it');
    const end = Date.now() + 3000;
    let got = null;
    while (Date.now() < end && !(got = h.mail.sent.find(m => /^(Drafted for you|Utkast åt dig):/.test(String(m.subject))))) await pause(25);
    assert.ok(got, 'the owner is mailed');
    assert.match(got.text, /…\n/, 'the cut is marked');
    assert.ok(!/visitor\n|warehou\n|photograph\n/.test(got.text), 'and never mid-word');
  });
});

describe('FE22-6 the manifest\'s problems speak Swedish too', () => {
  const MIG = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'migration.js'), 'utf8');
  const I18N = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
  test('no English problem sentence is written in the page', () => {
    assert.ok(!/is not a real date|is not a date HaTi can read|is not a number HaTi can read|could not be read — those cells/.test(MIG));
  });
  test('each problem key is in both books', () => {
    for (const k of ['mig_mp_not_real_date', 'mig_mp_not_a_date', 'mig_mp_only_as', 'mig_mp_not_a_number', 'mig_mp_bad_mult', 'mig_mp_negative',
      'mig_mp_head_one', 'mig_mp_head_other', 'mig_mp_more', 'mig_mp_f_effective', 'mig_mp_f_expiry', 'mig_mp_f_signed', 'mig_mp_f_value']) {
      const n = (I18N.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length;
      assert.equal(n, 2, k + ' in English and Swedish');
    }
  });
});

describe('FE22-7 the review sheet brings back dates and values, not the reader\'s answer object', () => {
  let Wn;
  before(async () => {
    const { buildWorld } = require('./world');
    const { runFileInContext } = require('./vmcache');
    const w = await buildWorld({ templates: true });
    Wn = w.win;
    const ctx = w.dom.getInternalVMContext();
    for (const f of ['js/migread.js', 'js/views/migration.js']) runFileInContext(path.join(__dirname, '..', f), ctx, f);
    Wn.toast = () => {}; Wn.renderMigration = () => {};
  });
  test('an ISO day and "2,500,000" come back as a day and a number; an empty cell writes nothing', async () => {
    const c = { id: 'MK-SH1', name: 'Imported', status: 'Signed', folder: 'proc', value: 0, metadata: { expiryDate: '2027-06-30' },
      migration: { batch: 'B-1', needsReview: true } };
    Wn.state = { contracts: [c], aiCfg: {} };
    Wn.canEdit = () => true; Wn.persist = () => {}; Wn.updateSidebarCounts = () => {};
    const csv = 'ID,Name,Effective date,Expiry date,Value\nMK-SH1,Imported,2024-03-01,,"2,500,000"\n';
    await Wn.migImportSheet({ name: 'sheet.csv', text: async () => csv });
    const got = JSON.parse(JSON.stringify(Wn.state.contracts[0]));
    assert.equal(got.metadata.effectiveDate, '2024-03-01', 'a day, not { value }');
    assert.equal(got.metadata.expiryDate, '2027-06-30', 'an empty cell leaves what stood');
    assert.equal(Number(got.metadata.value || got.value), 2500000, 'the value is brought back');
  });
});
