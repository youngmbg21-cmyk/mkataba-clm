/* SECURITY ROUND 2 — E10 "FAKE OR UNSAFE CODE PACKAGES" (7 Dec 2026).
   The checklist's fix: commit the lockfile, use npm ci, turn on dependency alerts, self-host what the page
   loads from a CDN. Each test below proves one part of it, from the place a person (or an attacker) would
   meet it: the git index, the build files, the header the live server actually sends, the HTML it serves, and
   the URLs the scanning path hands to its libraries.

   One part is held: render.yaml's build command. test/f659 (3c) pins `buildCommand: npm install` as a fact the
   Brain's wording states, so changing it needs the owner. The test that says so is named "GAP:" (the
   convention of security-audit.test.js): it PASSES while the gap stands and must be flipped, never deleted. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
/* Every outside host a page could pull code, style or fonts from. */
const CDN_RE = /(?:cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|cdn\.skypack\.dev|fonts\.googleapis\.com|fonts\.gstatic\.com|tessdata\.projectnaptha\.com)/i;
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const directives = csp => Object.fromEntries(String(csp).split(';').map(d => d.trim()).filter(Boolean)
  .map(d => { const [k, ...v] = d.split(/\s+/); return [k.toLowerCase(), v]; }));

describe('E10 (1) the lockfile is committed and holds every package to one checked copy', () => {
  test('E10-1a package-lock.json is tracked by git and not ignored', () => {
    assert.equal(git('ls-files', '--', 'package-lock.json').trim(), 'package-lock.json', 'package-lock.json is in the git index');
    assert.doesNotMatch(R('.gitignore'), /^\s*\/?package-lock\.json\s*$/m, '.gitignore no longer lists it');
  });
  test('E10-1b the lockfile matches package.json and every package is pinned by an integrity hash from npm', () => {
    const lock = JSON.parse(R('package-lock.json'));
    const pkg = JSON.parse(R('package.json'));
    assert.ok(lock.lockfileVersion >= 2, 'a modern lockfile');
    const root = lock.packages[''];
    assert.deepEqual(root.dependencies || {}, pkg.dependencies || {}, 'dependencies the same as package.json');
    assert.deepEqual(root.devDependencies || {}, pkg.devDependencies || {}, 'devDependencies the same as package.json');
    const entries = Object.entries(lock.packages).filter(([k]) => k);
    assert.ok(entries.length > 10, 'the whole tree is locked, not just the top');
    const loose = entries.filter(([, v]) => !v.link && !(v.integrity && /^sha512-/.test(v.integrity)
      && /^https:\/\/registry\.npmjs\.org\//.test(v.resolved || ''))).map(([k]) => k);
    assert.deepEqual(loose, [], 'every package comes from the npm registry with a sha512 hash');
  });
});

describe('E10 (2) builds install exactly what is locked (npm ci)', () => {
  test('E10-2a every job in the GitHub check installs with npm ci, never npm install', () => {
    const ci = R('.github/workflows/tests.yml');
    const runs = [...ci.matchAll(/^\s*-?\s*run:\s*(.+)$/gm)].map(m => m[1].trim());
    const installs = runs.filter(r => /^npm (ci|install|i)\b/.test(r));
    assert.ok(installs.length >= 3, 'each of the three jobs installs packages');
    assert.deepEqual(installs.filter(r => !/^npm ci\b/.test(r)), [], 'no job uses npm install');
  });
  test('GAP: render.yaml still builds with npm install — held for the owner (test/f659 3c pins it)', () => {
    /* Flip to `assert.match(YAML, /buildCommand: npm ci/)` once the owner lets f659 (3c) and the Brain's
       "npm install · npm start" wording move. */
    assert.match(R('render.yaml'), /buildCommand: npm install\b/);
  });
});

describe('E10 (3) dependency alerts are on: a committed Dependabot config', () => {
  test('E10-3a .github/dependabot.yml watches npm and the GitHub actions, at the root, on a schedule', () => {
    const p = path.join(ROOT, '.github', 'dependabot.yml');
    assert.ok(fs.existsSync(p), '.github/dependabot.yml exists');
    const y = fs.readFileSync(p, 'utf8');
    assert.equal(git('ls-files', '--', '.github/dependabot.yml').trim(), '.github/dependabot.yml', 'and is committed');
    assert.match(y, /^version:\s*2\s*$/m);
    for (const eco of ['npm', 'github-actions']) {
      const block = y.split(/\n\s*-\s+package-ecosystem:/).find(b => new RegExp('^\\s*"?' + eco + '"?\\s*$', 'm').test(b.split('\n')[0]));
      assert.ok(block, eco + ' is watched');
      assert.match(block, /directory:\s*"?\/"?/, eco + ' at the root');
      assert.match(block, /schedule:\s*\n\s*interval:\s*"?(daily|weekly)"?/, eco + ' checked on a schedule');
    }
  });
});

describe('E10 (4) the page loads nothing from a CDN, and the CSP allows none and no eval', () => {
  let h;
  before(async () => { h = await H.startHati(); });
  after(async () => { await h.stop(); });

  const cspOf = async p => { const r = await fetch(h.base + p); await r.arrayBuffer(); return r.headers.get('content-security-policy'); };

  test('E10-4a the served page\'s CSP has no unsafe-eval and names no outside host for code, style or fonts', async () => {
    const csp = await cspOf('/');
    assert.ok(csp, 'a CSP is sent');
    const d = directives(csp);
    for (const k of Object.keys(d)) assert.ok(!d[k].includes("'unsafe-eval'"), k + " has no 'unsafe-eval'");
    for (const k of ['default-src', 'script-src', 'worker-src', 'style-src', 'font-src']) {
      assert.ok(d[k], k + ' is set');
      assert.deepEqual(d[k].filter(s => /^https?:|^\*$|^https?:\/\/\*/.test(s)), [], k + ' allows no outside origin');
    }
    assert.doesNotMatch(csp, CDN_RE, 'no CDN host anywhere in the header (connect-src too)');
  });

  test('E10-4b the same header on every other door: an API answer, a vendor file, a 404, the deal page', async () => {
    for (const p of ['/api/status', '/vendor/chart.umd.min.js', '/no-such-page', '/deal/not-a-token', '/index.html']) {
      const csp = await cspOf(p);
      assert.ok(csp, p + ' carries a CSP');
      assert.doesNotMatch(csp, /'unsafe-eval'/, p + " has no 'unsafe-eval'");
      assert.doesNotMatch(csp, CDN_RE, p + ' names no CDN');
    }
  });

  test('E10-4c the HTML the server serves references no outside script, stylesheet or font host', async () => {
    const html = await (await fetch(h.base + '/')).text();
    const ext = [...html.matchAll(/<(script|link)\b[^>]*\b(?:src|href)\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]+)/gi)].map(m => m[2]);
    assert.deepEqual(ext, [], 'index.html loads nothing from another host');
    assert.doesNotMatch(html.replace(/<!--[\s\S]*?-->/g, ''), /@import\s+url\(\s*["']?https?:/i, 'no CSS @import from outside');
  });

  test('E10-4d no browser module reaches a CDN at run time (comments aside)', () => {
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(path.join(d, e.name)) : /\.(m?js)$/.test(e.name) ? [path.join(d, e.name)] : []);
    const hits = walk(path.join(ROOT, 'js')).filter(f => CDN_RE.test(stripComments(fs.readFileSync(f, 'utf8'))))
      .map(f => path.relative(ROOT, f));
    assert.deepEqual(hits, [], 'these modules still name a CDN host in code');
  });

  test('E10-4e every library the scanning path loads is served by HaTi itself, with a script type', async () => {
    const { buildWorld } = require('../test/world');
    const w = await buildWorld({ ocr: true });
    const W = w.win;
    assert.equal(typeof W.ocrLibUrls, 'function', 'ocr.js names its library URLs in one place');
    const u = W.ocrLibUrls();
    const base = new URL(W.document.baseURI).origin;
    const files = [u.pdfjs, u.pdfjsWorker, u.tesseract, u.tesseractOpts.workerPath,
      u.tesseractOpts.corePath.replace(/\/$/, '') + '/tesseract-core-simd-lstm.wasm.js',
      u.tesseractOpts.corePath.replace(/\/$/, '') + '/tesseract-core-lstm.wasm.js',
      u.tesseractOpts.langPath.replace(/\/$/, '') + '/eng.traineddata.gz'];
    for (const f of files) {
      const url = new URL(f);
      assert.equal(url.origin, base, f + ' is on the page\'s own origin');
      assert.match(url.pathname, /^\/vendor\//, f + ' lives under /vendor');
      const r = await fetch(h.base + url.pathname);
      const ct = r.headers.get('content-type') || '';
      const len = (await r.arrayBuffer()).byteLength;
      assert.equal(r.status, 200, url.pathname + ' is served');
      assert.ok(len > 1000, url.pathname + ' is the real library, not a stub');
      if (/\.m?js$/.test(url.pathname)) assert.match(ct, /javascript/, url.pathname + ' served as JavaScript (a module import needs it)');
    }
    assert.equal(u.pdfjsEval, false, 'pdf.js is told not to compile code with eval');
  });

  test('E10-4f the offline recogniser is started with HaTi\'s own paths, never its CDN defaults', async () => {
    const { buildWorld } = require('../test/world');
    const w = await buildWorld({ ocr: true });
    const W = w.win;
    let seen = null;
    W.Tesseract = { createWorker: async (lang, oem, opts) => { seen = { lang, opts };
      return { recognize: async () => ({ data: { text: 'x', confidence: 90 } }), terminate: async () => {} }; } };
    await W.ocrPageWithTesseract('data:image/png;base64,AAAA');
    assert.ok(seen && seen.opts, 'createWorker was given options');
    for (const k of ['workerPath', 'corePath', 'langPath']) {
      assert.ok(seen.opts[k], k + ' is set (left unset, Tesseract fetches from jsDelivr)');
      assert.doesNotMatch(seen.opts[k], CDN_RE, k + ' names no CDN');
      assert.equal(new URL(seen.opts[k]).origin, new URL(W.document.baseURI).origin, k + ' is our own origin');
    }
  });
});
