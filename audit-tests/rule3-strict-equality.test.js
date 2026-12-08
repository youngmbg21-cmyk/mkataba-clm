/* SECURITY ROUND 2 — RULE 3 (7 Dec 2026): USE STRICT COMPARISONS (===).
   Rule: every comparison uses === and !==, never == or != (loose == guesses conversions: "0" == 0 is true).
   The one form kept on purpose is `x == null` / `x != null`: the deliberate "null or undefined" check.
   Proof (the checklist): an automatic code rule (ESLint eqeqeq) fails the build if == appears; "npm run lint fails on
   a new ==". Fix needed: turn on eqeqeq (allowing == null) and fix what it finds.

   What this file proves:
   3.1  the REAL eslint.config.js puts eqeqeq on as an ERROR, ["always", {null:"ignore"}], on every file it lints:
        the server, the app (plain scripts AND the five ES modules, js/aimd.js included), the tests and the scripts;
   3.2  ATTACK: a NEW `==` / `!=` / `== undefined` / `== 0` planted in a server file and in an app file makes the lint
        fail, through the same config `npm run lint` uses; `== null` / `!= null` does not;
   3.3  the whole server/ and js/ tree passes the rule today (0 eqeqeq errors);
   3.4  ANOTHER ANGLE, not trusting the config: the code itself is parsed (every .js under server/, js/ — aimd.js
        included —, scripts/, audit-tests/, test/, and index.html's inline scripts) and holds no loose comparison
        other than the null form;
   3.5  BEHAVIOUR where a value arrives as a string from a request: a signing limit sent as "5000" and as 5000 is
        the same limit (an explicit Number(), never a loose compare), and a word that is not a number is refused. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ESLint, Linter } = require('eslint');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const WANT = ['error', 'always', { null: 'ignore' }];
const eslint = new ESLint({ cwd: ROOT });
const sevOf = s => (s === 2 || s === 'error') ? 'error' : (s === 1 || s === 'warn') ? 'warn' : 'off';

describe('Rule 3 — the code rule is on, as an error, everywhere the lint reads', () => {
  const FILES = ['server/server.js', 'js/core.js', 'js/app.js', 'js/negotiation.js', 'js/views/contract.js',
    'js/components.js', 'js/aimd.js', 'test/helpers.js', 'audit-tests/rule3-strict-equality.test.js',
    'scripts/restore-backup.js'];
  for (const f of FILES) {
    test('3.1 eqeqeq is ["error","always",{null:"ignore"}] on ' + f, async () => {
      assert.equal(await eslint.isPathIgnored(path.join(ROOT, f)), false, f + ' must not be left out of the lint');
      const cfg = await eslint.calculateConfigForFile(path.join(ROOT, f));
      const r = cfg && cfg.rules && cfg.rules.eqeqeq;
      assert.ok(r, 'eqeqeq is not configured for ' + f);
      const arr = Array.isArray(r) ? r : [r];
      assert.equal(sevOf(arr[0]), 'error', 'eqeqeq must be an error (it stops the build), not ' + sevOf(arr[0]));
      assert.deepEqual(arr.slice(1), WANT.slice(1));
    });
  }
});

describe('Rule 3 — a new loose comparison fails the lint (the Proof line)', () => {
  const BAD = [
    ['a number against a string', 'if (a == "1") use(a);'],
    ['not-equal', 'if (a != "0") use(a);'],
    ['against zero', 'if (a == 0) use(a);'],
    ['against undefined (only the null literal is the allowed form)', 'if (a == undefined) use(a);'],
    ['two variables', 'if (a == b) use(a);'],
  ];
  const HEAD = 'function use(x) { return x; }\nconst a = use(1), b = use("1");\n';
  for (const where of ['server/__rule3_probe.js', 'js/__rule3_probe.js', 'js/views/__rule3_probe.js']) {
    for (const [what, line] of BAD) {
      test('3.2 ' + what + ' in ' + where + ' is an eqeqeq ERROR', async () => {
        const [res] = await eslint.lintText(HEAD + line + '\n', { filePath: path.join(ROOT, where) });
        const hits = res.messages.filter(m => m.ruleId === 'eqeqeq');
        assert.equal(hits.length, 1, 'expected one eqeqeq report, got ' + JSON.stringify(res.messages.map(m => m.ruleId)));
        assert.equal(hits[0].severity, 2, 'the report must be an error, so `npm run lint` exits non-zero');
        assert.ok(res.errorCount >= 1);
      });
    }
    test('3.2 the null form (== null / != null) stays allowed in ' + where, async () => {
      const [res] = await eslint.lintText(HEAD + 'if (a == null || b != null) use(a);\n', { filePath: path.join(ROOT, where) });
      assert.deepEqual(res.messages.filter(m => m.ruleId === 'eqeqeq'), []);
    });
  }
});

describe('Rule 3 — the tree passes the rule today', () => {
  test('3.3 eslint over server/ and js/ reports 0 eqeqeq errors', async () => {
    const results = await eslint.lintFiles(['server', 'js']);
    const hits = [];
    for (const r of results) for (const m of r.messages) if (m.ruleId === 'eqeqeq') hits.push(path.relative(ROOT, r.filePath) + ':' + m.line);
    assert.ok(results.length > 100, 'the lint must actually read the tree (read ' + results.length + ' files)');
    assert.ok(results.some(r => r.filePath.endsWith(path.join('js', 'aimd.js'))), 'js/aimd.js is app code and is linted');
    assert.deepEqual(hits, []);
  });

  test('3.4 parsed, not configured: no loose comparison but the null form anywhere in the code', () => {
    const linter = new Linter({ configType: 'flat' });
    const MODULES = new Set(['js/app.js', 'js/negotiation.js', 'js/views/contract.js', 'js/views/settings.js', 'js/views/migration.js']);
    const loose = [], parseFail = [];
    let nullForm = 0, strict = 0, files = 0;
    const check = (label, src, sourceType) => {
      files++;
      const msgs = linter.verify(src, [{
        languageOptions: { ecmaVersion: 'latest', sourceType },
        plugins: { r3: { rules: { scan: { create: () => ({ BinaryExpression(n) {
          if (n.operator === '===' || n.operator === '!==') { strict++; return; }
          if (n.operator !== '==' && n.operator !== '!=') return;
          const isNullLit = s => s.type === 'Literal' && s.value === null && s.raw === 'null';
          if (isNullLit(n.left) || isNullLit(n.right)) nullForm++;
          else loose.push(label + ':' + n.loc.start.line);
        } }) } } } },
        rules: { 'r3/scan': 'error' },
      }], label);
      const fatal = msgs.filter(m => m.fatal);
      if (fatal.length) parseFail.push(label + ': ' + fatal[0].message);
    };
    const walk = d => {
      for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
        const rel = d + '/' + e.name;
        if (e.isDirectory()) { if (!/^test\/chromium\/shots$/.test(rel)) walk(rel); continue; }
        if (!e.name.endsWith('.js')) continue;
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        const type = MODULES.has(rel) ? 'module' : (rel.startsWith('js/') ? 'script' : 'commonjs');
        check(rel, src, type);
      }
    };
    for (const d of ['server', 'js', 'scripts', 'audit-tests', 'test']) walk(d);
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    let k = 0;
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) check('index.html#script' + (++k), m[1], 'script');
    assert.ok(k >= 1, 'index.html inline scripts were read');
    assert.deepEqual(parseFail, [], 'every file must parse, or it went unchecked');
    assert.ok(files > 300 && strict > 10000, 'the scan read the code (' + files + ' files, ' + strict + ' strict compares)');
    assert.ok(nullForm > 0, 'the null form is the one loose shape kept on purpose');
    assert.deepEqual(loose, [], 'loose comparisons left: ' + loose.length);
  });
});

describe('Rule 3 — behaviour: a value that arrives as a string is converted on purpose, never compared loosely', () => {
  let h, ws;
  before(async () => { h = await H.startHati(); ws = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(() => h && h.stop());

  const capOf = async () => {
    const boot = await ws.unrestricted.json('/api/bootstrap');
    return boot.me.signCap;
  };

  test('3.5 a signing limit sent as "5000" and as 5000 is the same number; "5,000x" and "abc" are refused', async () => {
    const id = ws.users.unrestricted.id;
    const asText = await ws.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: '5000' } });
    assert.equal(asText.status, 200, asText.text);
    const capText = await capOf();
    assert.equal(capText, 5000, 'the limit read back is the NUMBER 5000, whatever form it came in');
    assert.equal(typeof capText, 'number');

    const asNum = await ws.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: 7000 } });
    assert.equal(asNum.status, 200, asNum.text);
    assert.equal(await capOf(), 7000);

    for (const bad of ['abc', '5,000x', '-1']) {
      const r = await ws.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: bad } });
      assert.equal(r.status, 400, 'signCap ' + JSON.stringify(bad) + ' must be refused, not coerced');
      assert.equal(await capOf(), 7000, 'a refused value changes nothing');
    }
    /* the empty string and null are the deliberate "nobody decided" — checked explicitly, not by == */
    const clear = await ws.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: '' } });
    assert.equal(clear.status, 200, clear.text);
    assert.equal(await capOf(), null);
    const none = await ws.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: 'none' } });
    assert.equal(none.status, 200, none.text);
    assert.equal(await capOf(), 'none', '"none" is a decision (no limit), never read as 0 or as empty');
  });
});
