/* SECURITY ROUND 2 — Rule 16 "Put limits on loops, uploads and usage" and E13 "Logs" (7 Dec 2026).
   Rule 16's fix: per-person AI limits keep their counters in the DATABASE, so a limit survives a restart and two
   servers on one database share one count (every limiter, the sign-in guesses too).
   E13's fix: copilot_log (every Jambo question and answer) is kept for a retention period an admin can set, 90 days
   by default, enforced by a scheduled clean-up; the host's logs carry no contract text and no personal data.
   Each test was run RED against the unchanged code first (see docs/MAP-TESTS.md, SECURITY ROUND 2). */
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const dbOf = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
const killKeep = async h => { h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
const signIn = async (h, label, email, password) => {
  const c = h.client(label);
  const r = await c.json('/api/login', { method: 'POST', body: { email, password } });
  assert.ok(r && !r.error, 'signed in as ' + email);
  return c;
};
const graph = c => c.raw('/api/ai/graph', { method: 'POST', body: { query: 'group by value stream' } });

/* ======================================================================= Rule 16 */
describe('Rule 16 — a person over the AI limit is refused, and the count lives in the database', () => {
  let h, W;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/ai/config', { method: 'PUT', body: { rateLight: 3 } });
    assert.equal(r.status, 200);
  });
  after(async () => { await h.stop(); });

  test('the fourth light Jambo call in the window gets 429 with kind rateLimit; another person is not touched', async () => {
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await graph(W.unrestricted)).status);
    assert.deepEqual(codes.slice(0, 3).filter(s => s === 429), [], 'the first three pass the limiter: ' + codes);
    const last = await graph(W.unrestricted);
    assert.equal(last.status, 429);
    assert.equal(last.json.kind, 'rateLimit');
    assert.ok(Number(last.headers.get('retry-after')) > 0, 'Retry-After is said');
    /* per PERSON: a colleague on the same address still has their own three */
    assert.notEqual((await graph(W.novalues)).status, 429, 'a second person has their own count');
  });

  test('the count is a row in the database (rate_hits), keyed by the person, never by a name or an address', () => {
    const rows = dbOf(h.dataDir, d => d.prepare("SELECT key FROM rate_hits WHERE key LIKE 'ai-light:%'").all());
    assert.ok(rows.length >= 3, 'the light hits are stored: ' + rows.length);
    for (const r of rows) assert.match(r.key, /^ai-light:u:[A-Za-z0-9_-]+$/, 'keyed by the person id: ' + r.key);
    assert.ok(!rows.some(r => /@|Legal/.test(r.key)), 'no email or name in a key');
  });

  test('odd values: a negative, a fraction or a word is refused with 400 and the limit stands', async () => {
    for (const v of [-1, 2.5, 'lots']) {
      const r = await W.admin.raw('/api/ai/config', { method: 'PUT', body: { rateLight: v } });
      assert.equal(r.status, 400, 'rateLight ' + JSON.stringify(v));
    }
    const cfg = await W.admin.json('/api/ai/config');
    assert.equal(cfg.limits.rateLight, 3);
  });

  test('another role: an editor cannot lift the limit (403), a request with no session is 401', async () => {
    assert.equal((await W.unrestricted.raw('/api/ai/config', { method: 'PUT', body: { rateLight: 0 } })).status, 403);
    assert.equal((await h.client('nobody').raw('/api/ai/graph', { method: 'POST', body: { query: 'x' } })).status, 401);
  });
});

describe('Rule 16 — a limit survives a server restart', () => {
  test('a person at the Jambo limit is still refused by the NEXT server on the same data', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r16-'));
    const h1 = await H.startHati({ HATI_DATA: dir });
    const W = await H.seedWorkspace(h1, { approvalRules: [] });
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { rateLight: 2 } });
    for (let i = 0; i < 2; i++) assert.notEqual((await graph(W.unrestricted)).status, 429);
    assert.equal((await graph(W.unrestricted)).status, 429, 'refused before the restart');
    await killKeep(h1);
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const c = await signIn(h2, 'again', 'everything@example.co.ke', 'their-own-pass-9');
      const r = await graph(c);
      assert.equal(r.status, 429, 'still refused after the restart — red while the count lived in memory');
    } finally { await h2.stop(); }
  });

  test('another angle: wrong sign-in guesses (keyed by address, failures only) are still counted after a restart', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r16-'));
    const h1 = await H.startHati({ HATI_DATA: dir });
    await H.seedWorkspace(h1, { contracts: [], approvalRules: [] });
    const g = h1.client('guesser'); let last = 0;
    for (let i = 0; i < 10; i++) last = (await g.raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'wrong-' + i } })).status;
    assert.equal(last, 401, 'ten wrong guesses are each refused as wrong');
    assert.equal((await g.raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'wrong-x' } })).status, 429);
    await killKeep(h1);
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const r = await h2.client('guesser2').raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'wrong-after' } });
      assert.equal(r.status, 429, 'the eleventh guess after a restart is still refused');
    } finally { await h2.stop(); }
  });
});

/* ======================================================================= E13 */
const DAY = 864e5;
const addLog = (dir, daysAgo, q) => dbOf(dir, d => d.prepare(`INSERT INTO copilot_log (at, org_id, user_id, user_email, question, answer, cited_ids, tools_used, quote_drops, model, steps)
  VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(new Date(Date.now() - daysAgo * DAY).toISOString(), 'ws', 'u1', 'a@example.co.ke', q, 'an answer', '[]', '[]', 0, 'm', 1));
const logQs = dir => dbOf(dir, d => d.prepare('SELECT question FROM copilot_log ORDER BY id').all().map(r => r.question));

describe('E13 — copilot_log is kept for a retention period, then removed', () => {
  test('rows older than 90 days (the default) are removed by the scheduled clean-up, newer ones kept', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e13-'));
    const h1 = await H.startHati({ HATI_DATA: dir });
    await H.seedWorkspace(h1, { contracts: [], approvalRules: [] });
    addLog(dir, 200, 'two hundred days old'); addLog(dir, 91, 'ninety-one days old');
    addLog(dir, 89, 'eighty-nine days old'); addLog(dir, 1, 'yesterday');
    await killKeep(h1);
    /* the clean-up runs when the server starts and every twelve hours after */
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      assert.deepEqual(logQs(dir), ['eighty-nine days old', 'yesterday']);
      const c = await signIn(h2, 'admin2', 'admin@example.co.ke', 'adminpassword1');
      const cfg = await c.json('/api/ai/config');
      assert.equal(cfg.limits.logDays, 90, 'the retention is said where the other limits are');
      const log = await c.json('/api/ai/log');
      assert.equal(log.retentionDays, 90, 'the log itself says how long it is kept');
    } finally { await h2.stop(); }
  });

  test('an admin shortens the retention: older rows go at once; 0, a fraction or a word is refused', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
    try {
      addLog(h.dataDir, 60, 'sixty days old'); addLog(h.dataDir, 10, 'ten days old');
      for (const v of [0, -5, 1.5, 'forever']) {
        const r = await W.admin.raw('/api/ai/config', { method: 'PUT', body: { logDays: v } });
        assert.equal(r.status, 400, 'logDays ' + JSON.stringify(v) + ' refused');
      }
      assert.deepEqual(logQs(h.dataDir), ['sixty days old', 'ten days old'], 'nothing removed by a refused value');
      assert.equal((await W.unrestricted.raw('/api/ai/config', { method: 'PUT', body: { logDays: 1 } })).status, 403, 'an editor may not');
      const r = await W.admin.raw('/api/ai/config', { method: 'PUT', body: { logDays: 30 } });
      assert.equal(r.status, 200);
      assert.deepEqual(logQs(h.dataDir), ['ten days old']);
      assert.equal((await W.admin.json('/api/ai/config')).limits.logDays, 30);
    } finally { await h.stop(); }
  });

  test('the setting is drawn in Settings, in both books', () => {
    const ST = fs.readFileSync(path.join(ROOT, 'js/views/settings.js'), 'utf8');
    assert.match(ST, /stLimitField\('ai-log-days',i18t\('set_lim_log_days'\),i18t\('set_lim_log_days_sub'\),1\)/);
    assert.match(ST, /logDays:num\('ai-log-days'\)/);
    const I = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
    for (const k of ['set_lim_log_days', 'set_lim_log_days_sub'])
      assert.equal(I.split('\n').filter(l => l.trim().startsWith(k + ':')).length, 2, k + ' in both books');
  });
});

/* ---- the host's logs ----
   Every console call's CODE (what it prints that is not fixed words): literal text is dropped, a template's
   ${…} parts are kept, so "no answer from Anthropic" is words and ${row.answer} is data. */
function consoleCalls(src) {
  const out = []; const re = /console\.(log|warn|error|info|debug)\(/g; let m;
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length, depth = 1, q = null, inner = 0, code = '';
    for (; i < src.length && depth; i++) {
      const ch = src[i];
      if (q === '`' && !inner) {
        if (ch === '\\') { i++; continue; }
        if (ch === '`') { q = null; continue; }
        if (ch === '$' && src[i + 1] === '{') { inner = 1; i++; code += ' '; }
        continue;
      }
      if (q && q !== '`') { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
      if (inner) { if (ch === '{') inner++; else if (ch === '}') { inner--; if (!inner) continue; } code += ch; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue; }
      if (ch === '(') depth++; else if (ch === ')') depth--;
      code += ch;
    }
    out.push({ line: src.slice(0, m.index).split('\n').length, text: src.slice(m.index, i), code });
  }
  return out;
}
describe('E13 — HaTi writes no contract text and no personal data to the host\'s logs', () => {
  test('no console call in the server (or a js/ file it loads) prints a name, an address, a URL, a model\'s output or contract words', () => {
    const files = ['server/server.js', 'server/boardjudge.js'];
    const S = fs.readFileSync(path.join(ROOT, 'server/server.js'), 'utf8');
    for (const m of S.matchAll(/require\('\.\.\/js\/([a-z0-9]+)\.js'\)/g)) files.push('js/' + m[1] + '.js');
    const FORBIDDEN = /originalUrl|\bip\b|\.url\b|clientIp\(|req\.ip|\.email|\.name\b|openedBy|\.echo\b|\.want\b|out\.data\.content|question|answer|\.text\b|bodyHtml|heading|counterparty/;
    const bad = [];
    for (const f of [...new Set(files)]) {
      if (!fs.existsSync(path.join(ROOT, f))) continue;
      for (const c of consoleCalls(fs.readFileSync(path.join(ROOT, f), 'utf8')))
        if (FORBIDDEN.test(c.code)) bad.push(f + ':' + c.line + '  ' + c.text.slice(0, 120));
    }
    assert.deepEqual(bad, []);
  });

  test('a direct request: a refused Mailroom post leaves no address in the host log', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
    try {
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: 'e13-mailroom-key-0123456789', folder: '', plainKey: true } } });
      const r = await h.client('mail').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': 'wrong-key' }, body: { subject: 'x' } });
      assert.equal(r.status, 401);
      await new Promise(res => setTimeout(res, 150));
      const log = h.log();
      assert.match(log, /\[mailroom\] refused/, 'the refusal is still said');
      assert.ok(!/127\.0\.0\.1|::1\b/.test(log), 'no address in the host log');
      assert.ok(!/admin@example|Amina Otieno/.test(log), 'no person in the host log');
    } finally { await h.stop(); }
  });

  test('SECURITY.md says what HaTi writes to the host\'s logs, and how long copilot_log is kept', () => {
    const S = fs.readFileSync(path.join(ROOT, 'SECURITY.md'), 'utf8');
    assert.match(S, /## What HaTi writes to the host's logs/);
    assert.match(S, /copilot_log[^\n]*90 days/);
    assert.ok(!/Retention\/purge policy is an open decision/.test(S), 'the open decision is closed');
  });
});
