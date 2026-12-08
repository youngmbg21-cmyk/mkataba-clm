/* SECURITY ROUND 2 — RULE 10 "Wait for, and catch, every outside call" / "no silent catches" (7 Dec 2026).
   The rule: every database or outside-service call is awaited and sits inside a try…catch that LOGS the error and
   follows a planned fallback; empty catch blocks are banned. Fix plan: "Log in every catch; add no-empty and promise
   lint rules." Proof: "Code rules that fail the build on a missing await (no-floating-promises) and on empty catch
   blocks. A test simulates a database outage and checks the error is logged and the user is told to retry."

   What this file holds HaTi to:
   (1) A SOURCE SCAN, comments out of the reckoning (the code is parsed, so a comment inside a catch is not a body):
       every `catch` in server/ and js/ uses what it caught (passes it on, replies with it, logs it) or throws, and so
       does every `.catch(handler)`. A catch that only carries a comment saying why is still silent: it logs too.
   (2) THE LINT RULES BITE: `no-empty` (allowEmptyCatch:false), `hati/no-silent-catch` and `hati/no-floating-promise`
       are errors in eslint.config.js, a staged empty catch / silent .catch / un-awaited async call / bare .then each
       fails, and the real server/ and js/ pass them.
   (3) THE ONE WRITER, E13-CLEAN: hatiQuiet writes the place and a reference, never quoted words, an address or a
       path; a place firing in a loop is written once a minute and the next line COUNTS the ones between.
   (4) REAL ATTACKS ON A RUNNING SERVER: the database really refuses (a trigger that raises), nothing is mocked inside
       the server. A side record that used to vanish without a word now leaves a log line with a reference; a main
       write that fails tells the person to try again, with the same reference as the log.
   (5) THE BLOCKED LIST ONLY SHRINKS: places an EXISTING test pins word for word (`catch (_) {}` and the like) could
       not change without editing that test, which this round may not do. They are named one by one in
       test/rule10-blocked-known.json with the tests that hold them (Blocked – needs owner). Every entry must still
       meet exactly its count — a place fixed or gone fails until its line is taken out — and the list may not grow.
   Red at the parent (claude/lucid-ride-1oh56k): (1) 2,589 silent catches, (2) no such rules, (3) no js/quiet.js,
   (4a) the log said nothing. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const espree = require('espree');

function codeFiles() {
  const out = [];
  const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (e.name.endsWith('.js')) out.push(r); } };
  walk('server'); walk('js');
  return out;
}
function parse(src) {
  for (const sourceType of ['script', 'module']) {
    try { return espree.parse(src, { ecmaVersion: 2023, sourceType, range: true }); } catch { /* the other kind */ }
  }
  return null;
}
/* Is the caught value READ anywhere in the body (a nested function counts: it is passed on), not just `void e`? */
function reads(body, name) {
  let hit = false;
  (function walk(n, parent, key) {
    if (hit || !n || typeof n.type !== 'string') return;
    if (n.type === 'Identifier' && n.name === name) {
      const prop = parent && ((parent.type === 'MemberExpression' && key === 'property' && !parent.computed)
        || (parent.type === 'Property' && key === 'key' && !parent.computed));
      const voided = parent && parent.type === 'UnaryExpression' && parent.operator === 'void';
      if (!prop && !voided) { hit = true; return; }
    }
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, n, k)); else if (v && typeof v.type === 'string') walk(v, n, k); }
  })(body, null, null);
  return hit;
}
function throwsIn(body) {
  let hit = false;
  (function walk(n) {
    if (hit || !n || typeof n.type !== 'string') return;
    if (n.type === 'ThrowStatement') { hit = true; return; }
    if (/Function/.test(n.type)) return;
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
  })(body);
  return hit;
}
const BLOCKED = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/rule10-blocked-known.json'), 'utf8')).blocked;
/* the function a place sits in, read the way eslint.config.js's r10Where reads it */
function whereOf(stack) {
  for (let i = stack.length - 1; i >= 0; i--) {
    const n = stack[i], p = stack[i - 1];
    if (n.type === 'FunctionDeclaration' && n.id) return n.id.name;
    if (/Function/.test(n.type) && p) {
      if (p.type === 'VariableDeclarator' && p.id.type === 'Identifier') return p.id.name;
      if ((p.type === 'Property' || p.type === 'MethodDefinition') && p.key && p.key.type === 'Identifier') return p.key.name;
      if (p.type === 'AssignmentExpression' && p.left.type === 'MemberExpression' && !p.left.computed) return p.left.property.name;
    }
  }
  return '(top)';
}
/* -> { bad: places not on the blocked list, held: Map(entry index -> places met) } */
function silentCatches() {
  const bad = [], held = new Map(), used = new Map();
  const onList = (f, n, stack, src) => {
    const text = src.slice(n.range[0], n.range[1]).replace(/\s+/g, ' ').trim();
    const where = whereOf(stack);
    const i = BLOCKED.findIndex(b => b.file === f && b.rule === 'hati/no-silent-catch' && b.where === where && b.text === text);
    if (i < 0) return false;
    held.set(i, (held.get(i) || 0) + 1);
    used.set(i, (used.get(i) || 0) + 1);
    return used.get(i) <= BLOCKED[i].count;
  };
  for (const f of codeFiles()) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const ast = parse(src);
    if (!ast) { bad.push(f + ': does not parse'); continue; }
    const line = i => src.slice(0, i).split('\n').length;
    used.clear();
    const stack = [];
    (function walk(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'CatchClause') {
        const p = n.param;
        const ok = throwsIn(n.body) || (p && (p.type !== 'Identifier' || reads(n.body, p.name)));
        if (!ok && !onList(f, n, stack, src)) bad.push(`${f}:${line(n.range[0])} catch`);
      }
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed
        && n.callee.property.name === 'catch' && n.arguments.length === 1) {
        const fn = n.arguments[0];
        if (/Function/.test(fn.type)) {
          const p = fn.params[0];
          const ok = (fn.body.type === 'BlockStatement' && throwsIn(fn.body)) || (p && (p.type !== 'Identifier' || reads(fn.body, p.name)));
          if (!ok && !onList(f, n, stack, src)) bad.push(`${f}:${line(n.range[0])} .catch(handler)`);
        }
      }
      stack.push(n);
      for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
      stack.pop();
    })(ast);
  }
  return { bad, held };
}

describe('Rule 10 (1) — the source scan: no catch in server/ or js/ swallows what it caught', () => {
  test('every catch clause and every .catch(handler) uses its error or throws — a comment alone is not enough', () => {
    const { bad } = silentCatches();
    assert.equal(bad.length, 0, `${bad.length} silent catches, e.g.\n  ${bad.slice(0, 25).join('\n  ')}`);
  });

  test('the one writer is loaded first on both hosts: the app imports it first, the server requires it first, the test worlds load it', () => {
    const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
    const firstImport = /^import\s+'\.\/([\w./-]+)'/m.exec(app);
    assert.ok(firstImport, 'js/app.js imports');
    assert.equal(firstImport[1], 'quiet.js', 'js/quiet.js is the first file the app loads, before anything that can catch');
    const srv = fs.readFileSync(path.join(ROOT, 'server/server.js'), 'utf8');
    const firstJs = /require\('\.\.\/js\/([\w-]+)\.js'\)/.exec(srv);
    assert.equal(firstJs && firstJs[1], 'quiet', 'the server requires js/quiet.js before any other js/ file');
    assert.ok(srv.indexOf("require('../js/quiet.js')") < srv.indexOf('new DatabaseSync('), 'and before the database opens');
    for (const w of ['test/world.js', 'test/portalworld.js'])
      assert.match(fs.readFileSync(path.join(ROOT, w), 'utf8'), /'js\/quiet\.js'/, w + ' loads js/quiet.js like the app does');
  });
});

describe('Rule 10 (2) — the lint rules fail the build on an empty catch, a silent catch and a floating promise', () => {
  const { ESLint } = require('eslint');
  const eslint = new ESLint({ cwd: ROOT });
  const lint = async (code, file) => {
    const [r] = await eslint.lintText(code, { filePath: path.join(ROOT, file) });
    return r.messages.filter(m => m.severity === 2).map(m => m.ruleId);
  };

  test('the rules are on, as errors, for the server and the app', async () => {
    for (const f of ['server/server.js', 'js/core.js', 'js/app.js', 'js/views/contract.js']) {
      const cfg = await eslint.calculateConfigForFile(path.join(ROOT, f));
      const r = cfg.rules || {};
      const sev = v => (Array.isArray(v) ? v[0] : v);
      assert.ok([2, 'error'].includes(sev(r['no-empty'])), f + ': no-empty is an error (every empty block)');
      /* an empty CATCH is ESLint's own no-empty with allowEmptyCatch:false, run through the blocked list (5) */
      assert.ok([2, 'error'].includes(sev(r['hati/no-empty'])), f + ': hati/no-empty is an error');
      assert.equal(Array.isArray(r['hati/no-empty']) && r['hati/no-empty'][1] && r['hati/no-empty'][1].allowEmptyCatch, false, f + ': an empty catch is not allowed');
      assert.ok([2, 'error'].includes(sev(r['hati/no-silent-catch'])), f + ': hati/no-silent-catch is an error');
      assert.ok([2, 'error'].includes(sev(r['hati/no-floating-promise'])), f + ': hati/no-floating-promise is an error');
    }
  });

  test('a staged empty catch fails, on the server and in the browser', async () => {
    assert.ok((await lint('function a(){ try { a(); } catch (e) {} }\n', 'server/r10-staged.js')).includes('hati/no-empty'));
    assert.ok((await lint('function a(){ try { a(); } catch {} }\n', 'js/r10-staged.js')).includes('hati/no-empty'));
    assert.ok((await lint('function a(){ if (a) {} }\n', 'js/r10-staged.js')).includes('no-empty'), 'and any other empty block');
  });

  test('a staged catch that holds only a comment, or ignores what it caught, fails', async () => {
    assert.ok((await lint('function a(){ try { a(); } catch (_) { /* fine */ } }\n', 'server/r10-staged.js')).includes('hati/no-silent-catch'));
    assert.ok((await lint('function a(){ try { a(); } catch (e) { return null; } }\n', 'js/r10-staged.js')).includes('hati/no-silent-catch'));
    assert.ok((await lint('function a(){ try { a(); } catch (e) { void e; } }\n', 'js/r10-staged.js')).includes('hati/no-silent-catch'), 'void e is not a use');
    assert.ok((await lint('function a(p){ return p.catch(() => {}); }\n', 'server/r10-staged.js')).includes('hati/no-silent-catch'));
    assert.ok((await lint('function a(p){ return p.catch(() => null); }\n', 'js/r10-staged.js')).includes('hati/no-silent-catch'));
  });

  test('a staged floating promise fails: an un-awaited async call, and a .then with no rejection handler', async () => {
    assert.ok((await lint('async function s(){ return 1; }\nfunction a(){ s(); }\n', 'server/r10-staged.js')).includes('hati/no-floating-promise'));
    assert.ok((await lint('function a(p){ p.then(x => x); }\n', 'js/r10-staged.js')).includes('hati/no-floating-promise'));
    assert.ok((await lint('const s = async () => 1;\nfunction a(){ s(); }\n', 'js/r10-staged.js')).includes('hati/no-floating-promise'));
  });

  test('what the rules ask for passes: a catch that logs, a .catch that logs, an awaited call', async () => {
    const ok = "async function s(){ return 1; }\nasync function a(p){ try { await s(); } catch (e) { hatiQuiet('a', e); }\n  s().catch(e => hatiQuiet('a', e));\n  p.then(x => x, e => hatiQuiet('a', e));\n  return p.catch(e => { hatiQuiet('a', e); return null; }); }\n";
    const msgs = await lint(ok, 'server/r10-staged.js');
    assert.deepEqual(msgs.filter(r => /no-empty|hati\//.test(r || '')), []);
  });

  test('the real server/ and js/ pass all three rules', async () => {
    const only = new ESLint({ cwd: ROOT, ruleFilter: ({ ruleId }) => ruleId === 'no-empty' || /^hati\//.test(ruleId) });
    const results = await only.lintFiles(['server/**/*.js', 'js/**/*.js']);
    const bad = [];
    for (const r of results) for (const m of r.messages) if (m.severity === 2) bad.push(`${path.relative(ROOT, r.filePath)}:${m.line} ${m.ruleId}`);
    assert.equal(bad.length, 0, `${bad.length} problems, e.g.\n  ${bad.slice(0, 25).join('\n  ')}`);
  });
});

describe('Rule 10 (5) — the blocked list (older tests pin these places word for word) only shrinks', () => {
  /* written when the list was made: 141 entries, 147 places. A lower count is the list shrinking; never raise it. */
  const MADE_ENTRIES = 141, MADE_PLACES = 147;

  test('the list never grows past what it was made with, and every entry names the existing tests that hold it', () => {
    assert.ok(BLOCKED.length <= MADE_ENTRIES, `${BLOCKED.length} entries — the list only shrinks`);
    assert.ok(BLOCKED.reduce((a, b) => a + b.count, 0) <= MADE_PLACES, 'the places it lets through only shrink');
    for (const b of BLOCKED) {
      assert.ok(b.heldBy.length > 0, JSON.stringify(b) + ' names no test that holds it — then it is not blocked: fix it');
      for (const t of b.heldBy) assert.ok(fs.existsSync(path.join(ROOT, t)), t + ' (holding ' + b.file + ' ' + b.where + ') still exists');
      assert.ok(fs.existsSync(path.join(ROOT, b.file)), b.file + ' exists');
    }
  });

  test('every entry still meets exactly its count — a place fixed or gone fails until its line is taken out', async () => {
    const { ESLint } = require('eslint');
    const cfg = require('../eslint.config.js');
    const plug = cfg.find(c => c.plugins && c.plugins.hati).plugins.hati;
    assert.equal(plug.blocked.list.length, BLOCKED.length, 'the lint reads the same list');
    plug.blocked.seen.clear();
    const only = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: cfg, ruleFilter: ({ ruleId }) => /^hati\//.test(ruleId) });
    await only.lintFiles(['server/**/*.js', 'js/**/*.js']);
    const stale = BLOCKED.map((b, i) => [b, plug.blocked.seen.get(i) || 0]).filter(([b, n]) => n !== b.count);
    assert.equal(stale.length, 0, 'entries whose places moved on — take them out or lower their count:\n  ' +
      stale.slice(0, 20).map(([b, n]) => `${b.file} ${b.rule} in ${b.where}: met ${n}, says ${b.count}`).join('\n  '));
    /* and the source scan (1), which reads the code without ESLint, meets the same silent-catch places */
    const { held } = silentCatches();
    const scanStale = BLOCKED.map((b, i) => [b, held.get(i) || 0]).filter(([b, n]) => b.rule === 'hati/no-silent-catch' && n !== b.count);
    assert.equal(scanStale.length, 0, scanStale.slice(0, 10).map(([b, n]) => `${b.file} ${b.where}: scan met ${n}, list says ${b.count}`).join('\n'));
  });
});

describe('Rule 10 (3) — hatiQuiet, the one writer: a reference, no words of the contract, a cap that counts', () => {
  test('the line names the place and a reference, and leaves out quoted words, addresses, links and paths (E13)', () => {
    const Q = require('../js/quiet.js');
    const lines = [];
    const was = console.warn; console.warn = s => lines.push(String(s));
    try {
      const e = new SyntaxError('Unexpected token \'A\', "Amina Otieno signs the Supply Agreement" is not valid JSON');
      const ref = Q.hatiQuiet('r10-test:words', e);
      Q.hatiQuiet('r10-test:paths', new Error("ENOENT: no such file or directory, open '/srv/data/files/amina.pdf' for admin@example.co.ke at https://hati.example/x 10.1.2.3"));
      assert.match(ref, /^Q-[A-Z]{8}$/);
      assert.match(lines[0], /^\[hati\] r10-test:words failed and HaTi carried on — reference Q-[A-Z]{8}: SyntaxError: Unexpected token/);
      assert.ok(lines[0].includes(ref), 'the reference returned is the one written');
      assert.ok(!/Amina|Supply Agreement/.test(lines.join('\n')), 'no contract words, no names: ' + lines.join('\n'));
      assert.ok(!/admin@example|hati\.example|amina\.pdf|\/srv\/data|10\.1\.2\.3/.test(lines.join('\n')), 'no address, link, path or IP: ' + lines[1]);
    } finally { console.warn = was; }
  });

  test('a place firing in a loop is written once a minute, and the next line counts the ones in between', () => {
    const Q = require('../js/quiet.js');
    const lines = [];
    const was = console.warn, wasNow = Date.now;
    let t = 1e12;
    console.warn = s => lines.push(String(s)); Date.now = () => t;
    try {
      for (let i = 0; i < 50; i++) Q.hatiQuiet('r10-test:loop', new Error('busy'));
      assert.equal(lines.length, 1, 'fifty in a minute: one line');
      t += Q.QUIET_EVERY_MS + 1;
      Q.hatiQuiet('r10-test:loop', new Error('busy'));
      assert.equal(lines.length, 2);
      assert.match(lines[1], /\(49 more here since the last line\)/, 'the 49 not written are counted, never dropped unsaid');
    } finally { console.warn = was; Date.now = wasNow; }
  });

  test('odd values: nothing, a string, a number, an object with no message — each still a line', () => {
    const Q = require('../js/quiet.js');
    assert.equal(Q.hatiQuietWords(undefined), 'no error object');
    assert.equal(Q.hatiQuietWords(null), 'no error object');
    assert.equal(Q.hatiQuietWords(''), 'string');
    assert.equal(Q.hatiQuietWords(0), 'number: 0');
    assert.equal(Q.hatiQuietWords({}), 'Object');
  });
});

describe('Rule 10 (4) — real attacks: the database really refuses', () => {
  const forced = (h, sql) => { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db')); try { d.exec('PRAGMA busy_timeout = 5000'); d.exec(sql); } finally { d.close(); } };
  const waitFor = async (fn, ms = 3000) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 40)); } };

  test('a side record that used to vanish: the account trail refuses the viewer hand-on line — the role still changes, and the log now says so with a reference', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      forced(h, "CREATE TRIGGER r10_outage BEFORE INSERT ON account_acts WHEN NEW.kind = 'viewer-hand-on' BEGIN SELECT RAISE(FAIL, 'r10 forced outage'); END;");
      const before = h.log().length;
      const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { role: 'viewer' } });
      assert.equal(r.status, 200, 'the role change itself is the main write, and it stands');
      const line = await waitFor(() => h.log().slice(before).split('\n').find(l => /server:srvViewerHandOn(?: \(\d+\))? failed and HaTi carried on — reference Q-[A-Z]{8}/.test(l)));
      assert.ok(line, 'the refused trail line is written to the log, with its place and a reference:\n' + h.log().slice(before).slice(-1500));
      assert.match(line, /r10 forced outage/, 'with what the database said');
      assert.ok(!/Amina|admin@example|unrestricted@/.test(line), 'and no person in it (E13)');
    } finally { await h.stop(); }
  });

  test('another angle — the main write refuses: adding a person fails, the person is told to try again, and the log holds the same reference', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      forced(h, "CREATE TRIGGER r10_users_outage BEFORE INSERT ON users BEGIN SELECT RAISE(FAIL, 'r10 users outage'); END;");
      const r = await W.admin.raw('/api/users', { method: 'POST', body: { name: 'Neema Wanjiru', email: 'neema@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
      assert.equal(r.status, 500, 'a server failure answers 5xx, never 200');
      assert.match(r.json.error, /try again/i, 'the person is told to retry');
      const ref = (/ERR-[A-Z]{8}/.exec(r.json.error) || [])[0];
      assert.ok(ref, 'with a reference: ' + r.json.error);
      assert.ok(!/r10 users outage/.test(r.text), 'the database\'s words stay in the log');
      const line = await waitFor(() => h.log().split('\n').find(l => l.includes(ref)));
      assert.ok(line && /r10 users outage/.test(h.log()), 'the log carries the same reference and the detail');
    } finally { await h.stop(); }
  });
});
