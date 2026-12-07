/* SECURITY ROUND 2 — RULE 5 AND EXTRA E14 (7 Dec 2026).
   Rule 5, money is never computed in floating point: an amount is handled as whole minor units (cents, öre) of its
   currency, so a sum, a conversion and a comparison (the signing limit, an approval threshold, a total) is exact.
   Proof (the checklist's Fix plan): "a test sums 0.1 + 0.2 KES and gets exactly 0.30".
   E14, type checking: `npm run typecheck` (tsc --noEmit over tsconfig.json) passes, the money code is under
   `// @ts-check` in strict mode, nothing is silenced (@ts-ignore / @ts-nocheck / @ts-expect-error), and GitHub's
   check runs it.
   Every money test goes through the REAL server routes (the dashboard figures, the signing wall, the approval rules
   a reader without money rights is told) or the REAL shared functions both hosts load (js/jurisdiction.js). Nothing
   inside the server is mocked. Stored values are never rewritten: a record keeps the number it was given. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* a contract the way the fixtures make one, at any value and currency */
function money(id, value, folder, extra) {
  return Object.assign({
    id, name: 'Money ' + id, counterparty: 'Kabras Sugar', folder: folder || 'proc', value, valueType: 'standard',
    status: 'Under Review', template: 'RM', lastAction: '10 Jul 2026', expiry: '2030-06-30', hash: null, signedAt: null,
    fields: { value: String(value) }, metadata: { value, currency: 'KES' },
    comments: [], audit: [{ at: new Date().toISOString(), user: 'System', action: 'Created', detail: 'fixture' }],
    signatures: [], obligations: [], rounds: [],
  }, extra || {});
}

describe('Rule 5 — the shared money arithmetic (js/jurisdiction.js, both hosts) is exact', () => {
  const jx = require('../js/jurisdiction.js');
  let rates = {};
  before(() => { jx.fxSetRatesReader(() => rates); jx.fxSetHomeReader(() => 'KES'); });

  test('5.1 0.1 + 0.2 KES is exactly 0.30, and a long column of cents adds to the cent', () => {
    assert.equal(0.1 + 0.2 === 0.3, false, 'the trap itself: plain floating point misses');
    assert.equal(jx.moneyPlus(0.1, 0.2, 'KES'), 0.3);
    assert.equal(jx.moneySum([0.1, 0.2], 'KES'), 0.3);
    assert.equal(jx.moneySum(Array(10).fill(0.1), 'KES'), 1, 'ten ten-cent amounts are one shilling');
    assert.equal(jx.moneySum([1000000.10, 1000000.10, 1000000.10], 'KES'), 3000000.3);
    assert.equal(jx.moneyMinor(0.1 + 0.2, 'KES'), 30, 'a figure some float arithmetic left behind reads as its cents');
    assert.equal(jx.moneyMinor('1000000.10', 'SEK'), 100000010, 'a form field\'s text is read as the same amount');
    assert.equal(jx.moneyMinor('12abc', 'KES'), null, 'a word is no amount — never guessed');
    assert.equal(jx.moneyMinor(Infinity, 'KES'), null);
  });

  test('5.2 the minor unit is the currency\'s own: yen has none, the Kuwaiti dinar has three', () => {
    assert.equal(jx.moneyDigits('KES'), 2); assert.equal(jx.moneyDigits('SEK'), 2);
    assert.equal(jx.moneyDigits('JPY'), 0); assert.equal(jx.moneyDigits('UGX'), 0); assert.equal(jx.moneyDigits('KWD'), 3);
    assert.equal(jx.moneyRound(10.5, 'JPY'), 11, 'half away from zero');
    assert.equal(jx.moneyRound(-10.5, 'JPY'), -11, 'half away from zero, below zero too');
    assert.equal(jx.moneyRound(1.0005, 'KWD'), 1.001);
    assert.equal(jx.moneyRound(1.005, 'KES'), 1.01, 'the written 1.005 rounds up — the double just under it does not decide');
  });

  test('5.3 a stored figure round-trips: amount → minor units → amount is the same amount', () => {
    for (const v of [0, 0.01, 0.1, 0.3, 19.99, 1000000.10, 48000000, 123456789.12, 99999999999.99])
      assert.equal(jx.moneyMajor(jx.moneyMinor(v, 'KES'), 'KES'), v, String(v));
    assert.equal(jx.moneyMajor(jx.moneyMinor(1e17, 'KES'), 'KES'), 1e17, 'past 2^53 minor units: still exact (BigInt inside)');
  });

  test('5.4 a conversion is the exact product, rounded once to the home currency\'s cent', () => {
    rates = { USD: { rate: 129.5, at: '2026-12-07' }, EUR: { rate: 0.1, at: '2026-12-07' } };
    const h = jx.fxHome({ value: 1000.10, metadata: { currency: 'USD' } });
    assert.equal(h.converted, true);
    assert.equal(h.v, 129512.95, '1,000.10 × 129.5 = 129,512.95 — not rounded off to a whole shilling');
    assert.equal(jx.fxHome({ value: 0.3, metadata: { currency: 'EUR' } }).v, 0.03, '0.3 × 0.1 is 0.03, not 0.030000000000000002');
    assert.equal(jx.moneyConvert(0.1 + 0.2, 'USD', 'KES', 129.5), 38.85);
    /* round trip across a rate whose inverse is exact */
    assert.equal(jx.moneyConvert(jx.moneyConvert(12.34, 'KES', 'EUR', 0.5), 'EUR', 'KES', 2), 12.34);
    assert.equal(jx.moneyConvert(5, 'USD', 'KES', 0), null, 'no usable rate is no conversion — never a guess');
  });

  test('5.5 a comparison is made in minor units: a figure equal to its limit is not over it', () => {
    assert.equal(jx.moneyCmp(0.1 + 0.2, 0.3, 'KES'), 0);
    assert.equal(jx.moneyCmp(0.7 - 0.4, 0.3, 'KES'), 0, '0.29999999999999993 is thirty cents');
    assert.equal(jx.moneyCmp(0.31, 0.3, 'KES'), 1);
    assert.equal(jx.moneyCmp(0.29, 0.3, 'KES'), -1);
  });
});

describe('Rule 5 — through the real server: totals, the signing limit and the approval rules', () => {
  let h, W;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { contracts: [
      money('MON-1', 0.1), money('MON-2', 0.2),
      money('MON-3', 1000000.10, 'sales'), money('MON-4', 1000000.10, 'sales'), money('MON-5', 1000000.10, 'sales'),
      money('MON-CAP', 0.1 + 0.2), money('MON-USD', 1000.10, 'proc', { metadata: { value: 1000.10, currency: 'USD' } }),
      money('MON-RULE', 0.7 - 0.4),
    ], approvalRules: [{ id: 'r-30c', cond: { type: 'value', op: '>=', value: 0.3 }, approver: { role: 'admin' }, order: 1 }] });
  });
  after(async () => { await h.stop(); });

  test('5.6 the dashboard adds 0.1 + 0.2 KES to exactly 0.30, and three 1,000,000.10 to 3,000,000.30', async () => {
    const s = await W.admin.json('/api/stats');
    const proc = s.byFolder.find(r => r.folder === 'proc'), sales = s.byFolder.find(r => r.folder === 'sales');
    /* proc holds 0.1, 0.2, the 0.1+0.2 figure (0.30), USD (no rate yet: left out) and 0.7-0.4 (0.30) */
    assert.equal(proc.val, 0.9, 'proc: 0.10 + 0.20 + 0.30 + 0.30 = 0.90 exactly, got ' + proc.val);
    assert.equal(sales.val, 3000000.3, 'sales: three 1,000,000.10 make 3,000,000.30 exactly, got ' + sales.val);
    assert.equal(s.totalValue, 3000001.2, 'the headline is the exact sum too, got ' + s.totalValue);
    assert.deepEqual(s.fxMissing, { USD: 1 }, 'a currency with no rate is left out and named, never guessed');
  });

  test('5.7 another route, the same sums: the analytics roll-up is exact', async () => {
    const a = await W.admin.json('/api/analytics');
    const proc = a.byFolder.find(r => r.folder === 'proc'), sales = a.byFolder.find(r => r.folder === 'sales');
    assert.equal(proc.val, 0.9, 'got ' + proc.val);
    assert.equal(sales.val, 3000000.3, 'got ' + sales.val);
    const ur = a.byStatus.find(r => r.status === 'Under Review');
    assert.equal(ur.val, 3000001.2, 'every live contract, added by stage: got ' + ur.val);
  });

  async function sign(client, id) {
    const full = await client.json('/api/contracts/' + id);
    const baseVersion = full._v; delete full._v;
    H.bothSidesNamed(full);
    full.signatures = (full.signatures || []).concat([{ party: 'internal-planned', name: 'Unrestricted Legal',
      email: 'everything@example.co.ke', at: new Date().toISOString(), method: 'session-authenticated', form: 'typed' }]);
    return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion } });
  }

  test('5.8 a signer whose limit is exactly the value may sign it (0.1 + 0.2 against a 0.30 limit)', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: true }, approvalRules: [] } });
    await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 0.3 } });
    const r = await sign(W.unrestricted, 'MON-CAP');
    assert.equal(r.json && r.json.signCap, undefined, 'the signing limit refused a value equal to it: ' + JSON.stringify(r.json));
  });

  test('5.9 a converted value equal to the limit is not over it (USD 1,000.10 × 129.5 = KES 129,512.95)', async () => {
    await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: 129.5 } });
    await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 129512.95 } });
    const r = await sign(W.unrestricted, 'MON-USD');
    assert.equal(r.json && r.json.signCap, undefined, 'refused at its own limit: ' + JSON.stringify(r.json));
  });

  test('5.10 who must not: one cent over the limit is still refused, by the server', async () => {
    await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 0.29 } });
    const full = await W.unrestricted.json('/api/contracts/MON-RULE');
    assert.equal(full.value, 0.7 - 0.4, 'the stored record keeps the number it was given — never rewritten');
    const r = await sign(W.unrestricted, 'MON-RULE');
    assert.equal(r.status, 403);
    assert.equal(r.json.signCap, 0.29, 'refused by the signing limit');
    await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: false }, approvalRules: [] } });
  });

  test('5.11 an approval rule "at least 0.30" engages on a value of 0.7 − 0.4 (read by a reader without money rights)', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [{ id: 'r-30c', cond: { type: 'value', op: '>=', value: 0.3 }, approver: { role: 'admin' }, order: 1 }] } });
    const c = await W.novalues.json('/api/contracts/MON-RULE');
    assert.ok(c._ruleState && Array.isArray(c._ruleState.rules), 'the server answered the rule for a reader who cannot see money');
    assert.ok(c._ruleState.rules.includes('r-30c'), 'a 0.30 value slipped under a 0.30 threshold: ' + JSON.stringify(c._ruleState));
    const lo = await W.novalues.json('/api/contracts/MON-1');
    assert.ok(!lo._ruleState.rules.includes('r-30c'), 'and 0.10 is honestly under it');
  });
});

describe('E14 — type checking runs, passes and is not silenced', () => {
  const pkg = JSON.parse(read('package.json'));

  test('14.1 `npm run typecheck` is tsc --noEmit over tsconfig.json, in strict mode', () => {
    assert.ok(pkg.scripts && /\btsc\b.*--noEmit|--noEmit.*\btsc\b/.test(pkg.scripts.typecheck || ''), 'package.json has a typecheck script: ' + (pkg.scripts || {}).typecheck);
    assert.ok(pkg.devDependencies && pkg.devDependencies.typescript, 'typescript is a pinned dev dependency');
    const cfg = JSON.parse(read('tsconfig.json'));
    assert.equal(cfg.compilerOptions.strict, true, 'strict');
    assert.equal(cfg.compilerOptions.allowJs, true);
    assert.equal(cfg.compilerOptions.noEmit, true);
  });

  test('14.2 the money code is under // @ts-check and named in tsconfig.json', () => {
    const cfg = JSON.parse(read('tsconfig.json'));
    const files = [].concat(cfg.files || [], cfg.include || []);
    assert.ok(files.includes('js/jurisdiction.js'), 'the money code is in the checked set: ' + files.join(', '));
    for (const f of files.filter(f => f.endsWith('.js')))
      assert.match(read(f).slice(0, 400), /^\s*\/\/ @ts-check\b/m, f + ' starts with // @ts-check');
  });

  test('14.3 nothing silences the checker (no @ts-ignore, @ts-nocheck or @ts-expect-error anywhere)', () => {
    const hits = [];
    const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!['node_modules', 'vendor', 'coverage', '.git', 'prototype'].includes(e.name)) walk(p); }
      else if (/\.(js|ts)$/.test(e.name) && !p.startsWith(path.join('audit-tests', 'rule5-e14'))) {
        if (/@ts-(ignore|nocheck|expect-error)/.test(fs.readFileSync(path.join(ROOT, p), 'utf8'))) hits.push(p); } } };
    for (const d of ['js', 'server', 'test', 'audit-tests', 'types']) if (fs.existsSync(path.join(ROOT, d))) walk(d);
    assert.deepEqual(hits, []);
  });

  test('14.4 the type check passes (tsc exits 0 with no error)', () => {
    const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
    assert.ok(fs.existsSync(tsc), 'typescript is installed (npm ci)');
    const r = spawnSync(process.execPath, [tsc, '-p', path.join(ROOT, 'tsconfig.json')], { cwd: ROOT, encoding: 'utf8', timeout: 240000 });
    assert.equal(r.status, 0, 'tsc found errors:\n' + String(r.stdout || '').slice(0, 4000) + String(r.stderr || '').slice(0, 1000));
  });

  test('14.5 GitHub\'s check runs the type check', () => {
    assert.ok(/^\s*- run: npm run typecheck\s*$/m.test(read('.github/workflows/tests.yml')), 'the workflow has a `- run: npm run typecheck` step');
  });

  test('14.6 the checked code names no `any` type and declares no `var`', () => {
    const cfg = JSON.parse(read('tsconfig.json'));
    for (const f of [].concat(cfg.files || [], cfg.include || []).filter(f => /\.(js|ts)$/.test(f))) {
      const src = read(f);
      const tags = [...src.matchAll(/@(?:param|type|returns?|typedef|property|template)\s*\{([^}]*)\}/g)].map(m => m[1]);
      assert.deepEqual(tags.filter(t => /\bany\b|^\s*\*\s*$/.test(t)), [], f + ' names the type any in its JSDoc');
      if (f.endsWith('.ts')) assert.ok(!/[:<,|(]\s*any\b/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), f + ' names the type any');
      const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''");
      assert.ok(!/(^|[;{(\s])var\s/m.test(code), f + ' declares a var');
    }
  });
});
