/* SECURITY ROUND 2 — RULES 9 AND 11 (7 Dec 2026).
   Rule 9, keep error details private: when something fails, the person gets a fixed plain sentence and a short
   reference number; the full detail (the AI provider's own words, a database message, a stack) goes to the server
   log under that same reference. Proof: a test forces a failure; the reply has a generic message and a reference
   number, while the log holds the detail. Asking for a contract you can't see gives the same "not found" whether it
   exists or not.
   Rule 11, honest status codes: a failure answers 4xx or 5xx, never 200 with ok:false. Proof: tests force each
   failure and check the code (400, 401, 403, 404, 500).
   Every failure here is REAL: the provider stand-in answers a real 500 with its own words, a closed port really
   refuses, a table really dropped from the database really throws. Nothing is mocked inside the server. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const SRV = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
const I18N = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
const REF_RE = /ERR-[A-Z]{8}/;
const PROVIDER_WORDS = 'scripted provider failure';   // what test/helpers' stand-in provider says on a failure
const refOf = s => { const m = REF_RE.exec(String(s || '')); return m ? m[0] : null; };
const waitFor = async (fn, ms = 3000) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 40)); } };

describe('Rule 9 — a failure says a fixed sentence and a reference; the detail is in the log', () => {
  let h, ai, W;
  before(async () => {
    ai = await H.startScriptedAi();
    h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); await ai.stop(); });

  test('9.1 the AI provider refuses: no provider words reach the person, a reference does, the log has both', async () => {
    ai.reset(); ai.script(500, 500);
    const r = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: '1. Term. This agreement runs for one year.' } });
    assert.equal(r.status, 502);
    assert.equal(r.json.kind, 'provider', 'still said as the provider\'s failure');
    assert.ok(!r.text.includes(PROVIDER_WORDS), 'the provider\'s own words never reach the person: ' + r.text);
    const ref = refOf(r.json.error);
    assert.ok(ref, 'the sentence carries a reference: ' + r.json.error);
    assert.equal(r.json.ref, ref, 'and the reply names it on its own too');
    assert.match(r.json.error, /^Jambo provider error \(500\): Jambo could not answer just now\. Please try again in a moment\. Reference ERR-[A-Z]{8}\.$/);
    const line = await waitFor(() => h.log().split('\n').find(l => l.includes(ref)));
    assert.ok(line, 'the server log carries the reference');
    assert.ok(line.includes(PROVIDER_WORDS), 'and, beside it, the provider\'s own words: ' + line);
  });

  test('9.2 another route, the streamed chat: the error event and the admin\'s log row hold the fixed words only', async () => {
    ai.reset(); ai.script(500);
    const q = 'rule9: provider down while streaming';
    const r = await W.admin.raw('/api/ai/chat/stream', { method: 'POST', body: { messages: [{ role: 'user', content: q }] } });
    assert.ok(!r.text.includes(PROVIDER_WORDS), 'no provider words in the stream: ' + r.text);
    const ref = refOf(r.text);
    assert.ok(ref, 'the error event carries a reference: ' + r.text);
    await waitFor(() => h.log().includes(ref));
    assert.ok(h.log().split('\n').some(l => l.includes(ref) && l.includes(PROVIDER_WORDS)), 'the log holds the detail under the reference');
    const log = await W.admin.json('/api/ai/log?limit=500');
    const row = (log.entries || []).find(e => e.question === q);
    assert.ok(row, 'the turn is on the record');
    assert.ok(!String(row.answer).includes(PROVIDER_WORDS), 'Jambo\'s log, read by admins in the app, holds no provider words either: ' + row.answer);
  });

  test('9.3 every failure gets its own reference', async () => {
    ai.reset(); ai.script(500, 500, 500, 500);
    const a = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: '1. Term. One year.' } });
    const b = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: '1. Term. Two years.' } });
    assert.ok(refOf(a.json.error) && refOf(b.json.error));
    assert.notEqual(refOf(a.json.error), refOf(b.json.error));
  });

  test('9.3b a reference never carries a digit, so it can never read as a status ("401" names a rejected key in the browser)', async () => {
    ai.reset(); ai.script(...Array(24).fill(500));
    for (let i = 0; i < 12; i++) {
      const r = await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: '1. Term. Year ' + i + '.' } });
      assert.match(r.json.ref || '', /^ERR-[A-Z]{8}$/);
      assert.doesNotMatch(r.json.ref, /\d/);
    }
  });

  test('9.4 a database failure: a 500 with the plain sentence and a reference; the table\'s name only in the log', async () => {
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { d.exec('DROP TABLE my_items'); } finally { d.close(); }
    const r = await W.admin.raw('/api/me/items');
    assert.equal(r.status, 500, 'Rule 11: a server failure says 500');
    assert.ok(!/my_items|no such table|SQLITE/i.test(r.text), 'no database detail reaches the person: ' + r.text);
    const ref = refOf(r.json.error);
    assert.ok(ref, 'a reference is given: ' + r.text);
    assert.equal(r.json.ref, ref);
    const line = await waitFor(() => h.log().split('\n').find(l => l.includes(ref)));
    assert.ok(line && /no such table: my_items/.test(h.log().slice(h.log().indexOf(ref))), 'the log holds the database\'s own words under the reference');
  });

  test('9.5 a contract you cannot see reads exactly like one that does not exist', async () => {
    const hidden = await W.restricted.raw('/api/contracts/MK-B1');
    const none = await W.restricted.raw('/api/contracts/MK-DOES-NOT-EXIST');
    assert.equal(hidden.status, 404);
    assert.equal(none.status, 404);
    assert.deepEqual(hidden.json, none.json, 'the same words, so nobody learns which ids exist');
  });
});

describe('Rule 9 — attack from another angle: the connection itself fails (a thrown error, not a reply)', () => {
  let h, W;
  before(async () => {
    /* a port nothing ever listens on (1, reserved): a freed test port could be taken by another test in the full run,
       which then answered this one (seen 8 Dec 2026: 9.7 got a reply, not a refused connection) */
    const base = 'http://127.0.0.1:1';
    h = await H.startHati({ ANTHROPIC_BASE_URL: base });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('9.6 the plain chat: no "fetch failed", no address, no port — a fixed sentence and a reference', async () => {
    const r = await W.admin.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'rule9: nobody home' }] } });
    assert.equal(r.status, 502);
    assert.ok(!/fetch failed|ECONNREFUSED|127\.0\.0\.1|connect /i.test(r.text), 'the machine\'s words never reach the person: ' + r.text);
    const ref = refOf(r.json.error);
    assert.ok(ref, r.text);
    assert.match(r.json.error, /^Jambo request failed: Jambo could not answer just now\. Please try again in a moment\. Reference ERR-[A-Z]{8}\.$/);
    await waitFor(() => h.log().includes(ref));
    const after = h.log().slice(h.log().indexOf(ref));
    assert.match(after.split('\n').slice(0, 6).join('\n'), /fetch failed|ECONNREFUSED/, 'the log keeps what really happened');
  });

  test('9.7 the scan route (OCR) too', async () => {
    const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const r = await W.admin.raw('/api/ai/ocr', { method: 'POST', body: { pages: [PX] } });
    assert.ok(r.status >= 500, 'a failure is a 5xx: ' + r.status);
    assert.ok(!/fetch failed|ECONNREFUSED|127\.0\.0\.1/i.test(r.text), r.text);
    assert.ok(refOf(r.json.error), r.text);
  });
});

describe('Rule 9 — every place, read off the source', () => {
  test('9.8 no reply, stream event, stored note or AI tool result is built from an error\'s own message or the provider\'s text', () => {
    /* the inventory command, in code: every line that reads an error's message or the provider's error text, minus
       the lines that only write the server log (console.*) or only test it (a regex) */
    const lines = SRV.split('\n').map((l, i) => ({ n: i + 1, l }));
    const reads = lines.filter(x => /\b(e|err|error|ex|e2)\.message\b/.test(x.l)                       // an error's own words
      || /String\((resp|out|r\.resp|R\.resp|lastResp|first)\.error\b|\+ (resp|out|r\.resp|R\.resp)\.error\b/.test(x.l));   // the provider's text
    const left = reads.filter(x => !/console\.(warn|error|log)\(/.test(x.l) && !/srvFailLog\(/.test(x.l) && !/^\s*(\/\/|\/?\*)/.test(x.l));
    const KNOWN_SAFE = [
      /const isBusyErr = e => \/SQLITE_BUSY/,            // reads the code to decide a retry; says nothing to anyone
      /tool result that used to carry `e\.message`/,     // the comment over the helpers
    ];
    const bad = left.filter(x => !KNOWN_SAFE.some(re => re.test(x.l)));
    assert.deepEqual(bad.map(x => x.n + ': ' + x.l.trim().slice(0, 160)), []);
  });

  test('9.9 the new sentences are translated whole, in both books, the reference kept', () => {
    /* the browser's own lookup (js/i18n.js srvMsg), run as written, with the Swedish book */
    const pick = re => { const m = I18N.match(re); assert.ok(m, 'found ' + re); return m[0]; };
    const src = [
      pick(/const STRINGS = \{[\s\S]*?\n\};/), pick(/const SRV_MSG = \{[\s\S]*?\n\};/), pick(/const SRV_MSG_PREFIX = \[[\s\S]*?\n\];/),
      pick(/const SRV_MSG_PATTERN = \[[\s\S]*?\n\];/), pick(/const SRV_MSG_REF = [^\n]*\n/), pick(/function srvMsgRef\(raw\) \{[\s\S]*?\n\}/),
      pick(/function srvMsg\(msg\) \{[\s\S]*?\n\}/),
    ].join('\n');
    const load = lang => new Function(src + `
      const t = (k, v) => { let s = (STRINGS['${lang}'] && STRINGS['${lang}'][k] != null) ? STRINGS['${lang}'][k] : STRINGS.en[k];
        return String(s).replace(/\\{(\\w+)\\}/g, (_, n) => (v && v[n] != null) ? v[n] : '{' + n + '}'); };
      return srvMsg;`)();
    const sv = load('sv'), en = load('en');
    const said = [
      'Jambo provider error (500): Jambo could not answer just now. Please try again in a moment. Reference ERR-ACDEFGHJ.',
      'Jambo request failed: Jambo could not answer just now. Please try again in a moment. Reference ERR-ACDEFGHJ.',
      'Something went wrong on the server. Please try again in a moment. Reference ERR-ACDEFGHJ.',
      'The monthly report could not be sent: Something went wrong on our side. Reference ERR-ACDEFGHJ.',
      'The contract record could not be read. Reference ERR-ACDEFGHJ.',
    ];
    for (const s of said) {
      assert.equal(en(s), s, 'English reads as the server said it');
      const out = sv(s);
      assert.ok(out.includes('ERR-ACDEFGHJ'), 'the reference is kept: ' + out);
      assert.ok(!/could not|Please|Something went|Reference/.test(out), 'no English left in the Swedish: ' + out);
    }
    assert.equal(sv('Jambo provider error (500): Jambo could not answer just now. Please try again in a moment. Reference ERR-ACDEFGHJ.'),
      'Fel från Jambo-leverantören (500): Jambo kunde inte svara just nu. Försök igen om en stund. Referens ERR-ACDEFGHJ.');
  });
});

describe('Rule 11 — failures answer with an honest status code', () => {
  let h, W, viewer;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Read Only', email: 'viewer-r11@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('viewer-r11');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer-r11@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    const c = H.fixtureContract('MK-R11', 'No address', 'Nordkust', H.FOLDER_A, 1e6, 'Signed', 'Words.');
    c.obligations = [{ id: 'th', desc: 'Something they owe', due: '2026-01-01', status: 'open', party: 'theirs' }];
    await H.plantContract(h, W.admin, c);
  });
  after(async () => { await h.stop(); });

  test('11.1 a chase preview with nobody to write to is a 409, not 200 ok:false', async () => {
    const r = await W.admin.raw('/api/contracts/MK-R11/chase-preview?obligationId=th');
    assert.equal(r.status, 409, r.text);
    assert.equal(r.json.reason, 'no-address', 'the reason still rides on the reply');
    assert.ok(r.json.error, 'and a sentence says it');
  });

  test('11.2 the same with a contact id that leads nowhere', async () => {
    const r = await W.admin.raw('/api/contracts/MK-R11/chase-preview?obligationId=th&contactId=p-nobody');
    assert.equal(r.status, 409, r.text);
    assert.equal(r.json.reason, 'contact');
  });

  test('11.3 400, 401, 403, 404: each failure says its own code', async () => {
    const bad = await fetch(h.base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: h.base }, body: '{"email":' });
    assert.equal(bad.status, 400, 'broken JSON');
    assert.equal((await h.client('nobody').raw('/api/contracts')).status, 401, 'not signed in');
    const v = await viewer.raw('/api/contracts/MK-A1', { method: 'DELETE' });
    assert.equal(v.status, 403, 'a Viewer may not delete: ' + v.text);
    assert.equal((await W.admin.raw('/api/contracts/MK-NOPE-R11')).status, 404, 'not found');
  });

  test('11.4 no route answers 200 with ok:false but the two an owner\'s ruling holds (see the report)', () => {
    /* GET chase-preview is fixed (11.1). The other two named by the audit — POST /api/contracts/:id/chase and the
       handover's chase — are pinned at 200 by test/f255 and test/f388, so they wait for the owner. This list may only
       shrink. */
    const hits = SRV.split('\n').map((l, i) => ({ n: i + 1, l })).filter(x => /res\.(status\(200\)\.)?json\(\{\s*ok:\s*false/.test(x.l));
    const tags = hits.map(x => /emailError: 'The agreed wording was downloaded/.test(SRV.split('\n').slice(x.n - 1, x.n + 1).join('\n')) ? 'handover-chase'
      : /reason: 'no-address', to: null,\s*$/.test(x.l) ? 'chase' : 'OTHER ' + x.n + ': ' + x.l.trim());
    assert.deepEqual(tags.sort(), ['chase', 'handover-chase']);
  });
});
