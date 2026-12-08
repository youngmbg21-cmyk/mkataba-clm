/* THE PROOFREADER.
 *
 * WHY THIS EXISTS. Nothing in this project checked that a name being called is
 * a name that exists. rlPaperFootHtml was written, called from signatureBlock
 * and never added to its module's window exports, so for a year every screen
 * silently took the fallback branch and drew a placeholder foot instead of the
 * parties. Nothing caught it because nothing was looking: a call to a function
 * that is defined nowhere is not a syntax error, it is a runtime error on the
 * one path that reaches it, and this app has a great many paths.
 *
 * WHAT IT IS NOT. It is not a style police. Every rule below is here because a
 * violation of it is a BUG — something that will misbehave at runtime, not
 * something that offends a convention. Formatting, naming and spacing are
 * deliberately unjudged: this codebase has its own voice and a linter arguing
 * with it would be noise, and noise is how a check gets ignored.
 *
 * HOW THE GLOBALS WORK, and why there is no list to maintain. index.html loads
 * js/*.js as plain scripts, so every top-level declaration is a global that
 * every other file may call. A hand-written list of those names would be stale
 * within a week and would then start reporting real code as broken. So the
 * list is READ OUT OF THE CODE at config load: every top-level function, const,
 * let, var and class across js/ becomes a known name. Add a function tomorrow
 * and it is known tomorrow, with nothing to remember.
 *
 * That is also precisely what gives no-undef its teeth here: a name that no
 * file declares and no browser provides is a name nothing will ever resolve.
 */

const fs = require('fs');
const path = require('path');

/* Every top-level declaration in js/ — column 0, which is this codebase's own
   convention for "this is a global". Indented declarations are locals and are
   deliberately not collected: they are not reachable from another file. */
function topLevelNames(dir, out = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { topLevelNames(full, out); continue; }
    if (!entry.name.endsWith('.js')) continue;
    let src;
    /* Rule 10: an unreadable file is said, never skipped quietly (its names would then read as undefined everywhere) */
    try { src = fs.readFileSync(full, 'utf8'); } catch (e) { throw new Error('eslint.config.js could not read ' + full + ': ' + e.message); }
    /* A binary-ish file (js/aimd.js carries embedded data) reads fine as utf8
       but has nothing to collect; the patterns simply find nothing. */
    /* THE SECOND WAY THIS APP MAKES A GLOBAL, and leaving it out is what made
       the first run of this config report 506 problems that were not problems:
       `window.PORTAL_MODE = …` and `Object.assign(window, {…})` are as much a
       declaration here as `const` is. Collected at any indentation, because a
       window assignment is routinely written inside an if or a function. */
    for (const m of src.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) out.add(m[1]);
    /* Brace-counted rather than matched with a non-greedy regex. An export list
       routinely holds a value with braces of its own —
       `tplLibAll: () => ({ list: … })` — and a lazy `\{...\}` stops at the
       FIRST inner close, silently truncating the list from that point on. That
       is what made tplLibAll read as undefined at four call sites while being
       exported in plain sight. */
    for (const m of src.matchAll(/Object\.assign\(\s*window\s*,\s*\{/g)) {
      let i = m.index + m[0].length, depth = 1;
      while (i < src.length && depth > 0) {
        const ch = src[i];
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        i++;
      }
      /* Comments come out first. This codebase explains its exports in prose
         right above them, and that prose carries brackets and commas of its
         own — which both skews the depth count and leaves the name buried
         behind a paragraph where the reader below cannot find it. */
      const body = src.slice(m.index + m[0].length, i - 1)
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/[^\n]*/g, ' ');
      /* Names at depth 0 of this object: a key, shorthand or otherwise. */
      let d = 0, buf = '';
      const take = () => {
        const n = /^\s*([A-Za-z_$][\w$]*)\s*[:,]?\s*$|^\s*([A-Za-z_$][\w$]*)\s*:/.exec(buf);
        if (n) out.add(n[1] || n[2]);
        buf = '';
      };
      for (const ch of body) {
        if ('{(['.includes(ch)) d++;
        else if ('})]'.includes(ch)) d--;
        if (ch === ',' && d === 0) { take(); continue; }
        buf += ch;
      }
      take();
    }
    for (const line of src.split('\n')) {
      let m = /^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/.exec(line);
      if (m) { out.add(m[1]); continue; }
      m = /^class\s+([A-Za-z_$][\w$]*)/.exec(line);
      if (m) { out.add(m[1]); continue; }
      m = /^(?:const|let|var)\s+(.+)$/.exec(line);
      if (m) {
        /* `const A = 3, B = 14;` declares two globals, so take every name that
           sits at the head of a declarator rather than only the first. */
        for (const d of m[1].split(',')) {
          const n = /^\s*([A-Za-z_$][\w$]*)\s*(?:=|;|$)/.exec(d);
          if (n) out.add(n[1]);
        }
      }
    }
  }
  return out;
}

const APP_GLOBALS = {};
for (const n of topLevelNames(path.join(__dirname, 'js'))) APP_GLOBALS[n] = 'writable';

/* CALLED, BUT DEFINED NOWHERE — the standing list, and it is meant to shrink.
 *
 * Each of these is reached through a guard (`typeof x === 'function'` or
 * `window.x`), so nothing throws: the guard is simply always false and the
 * fallback branch is the only branch that has ever run. That is exactly the
 * shape of the rlPaperFootHtml fault this file was written for — the guard
 * makes the absence quiet, which is what let it live.
 *
 * THREE CAME OFF ON 21 Aug 2026, the day after the list was written, which is
 * the list working as intended:
 *   exportContractPdf  the round's Export button, which had never once produced
 *                      a file. exportPDF was there the whole time and is what
 *                      every other export in the product calls; the handler now
 *                      calls it. (Owner: keep the button and make it work.)
 *   wordVersionList    the version number in a Word round-trip's audit line.
 *                      listedVersions() is the real reading; the sentence had
 *                      always printed v2 whatever the truth was.
 *   persistUi          deleted rather than pointed anywhere: the line above it
 *                      already saved the preference, so the call bought nothing
 *                      even in principle.
 *
 * They are listed here rather than silenced at the call site so that this file
 * is the one place the outstanding set can be read, and so a NEW undefined name
 * anywhere still fails the run. When one is implemented, delete its line; when
 * one is confirmed dead, delete the call instead.
 *
 *   closeSidePanel     test/chromium/playbook-opens-read-verify.js — the
 *                      harness tries to shut the side panel before reading Key
 *                      terms. The guard is false, so it never shuts: the check
 *                      passes for a reason its author did not intend.
 *   portalContract     test/audit/sim-a-four-rounds.audit.js — the second half
 *                      of `PORTAL_OPTS.contract || (window.portalContract && …)`.
 *                      The first half is what has always answered.
 */
const KNOWN_ABSENT = ['closeSidePanel', 'portalContract'];
/* SCAN is not the app's — it is the scan harness's page builders, injected
   into the browser by test/scan/pagebuild.js through addInitScript, so the
   names inside a page.evaluate callback resolve to it exactly as the app's own
   globals do. Named here rather than left as two errors, because a proofreader
   with known noise in it is one people stop reading. */
KNOWN_ABSENT.push('SCAN');
for (const n of KNOWN_ABSENT) APP_GLOBALS[n] = 'readonly';

/* The browser's own furniture. Kept short and explicit rather than pulled from
   a package: this app targets an ordinary browser and the list does not move. */
const BROWSER = [
  'window', 'document', 'navigator', 'location', 'history', 'screen', 'console',
  'localStorage', 'sessionStorage', 'fetch', 'Headers', 'Request', 'Response',
  'FormData', 'URL', 'URLSearchParams', 'Blob', 'File', 'FileReader', 'Image',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask',
  'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback',
  'alert', 'confirm', 'prompt', 'getComputedStyle', 'matchMedia', 'crypto', 'btoa', 'atob',
  'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'DragEvent',
  'Node', 'Element', 'HTMLElement', 'HTMLInputElement', 'HTMLCanvasElement', 'Text',
  'DOMParser', 'XMLSerializer', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver',
  'AbortController', 'WebSocket', 'EventSource', 'Worker', 'performance', 'structuredClone',
  'TextEncoder', 'TextDecoder', 'Intl', 'Chart', 'getSelection', 'Range', 'Notification',
  'CSS', 'DocumentFragment', 'HTMLTextAreaElement', 'HTMLSelectElement', 'ClipboardItem',
  'NodeFilter', 'NodeIterator', 'TreeWalker', 'XPathResult',
  'CompressionStream', 'DecompressionStream', 'ReadableStream', 'WritableStream',
  /* Bare on the global object, so they are written without `window.` */
  'addEventListener', 'removeEventListener', 'dispatchEvent', 'scrollTo', 'scrollBy',
  'open', 'close', 'print', 'focus', 'blur', 'innerWidth', 'innerHeight', 'devicePixelRatio',
];
const browserGlobals = {};
for (const n of BROWSER) browserGlobals[n] = 'readonly';

/* RULE 10 — NO ERROR IS SWALLOWED SILENTLY (security round 2, 7 Dec 2026: "Log in every catch; add no-empty and
 * promise lint rules"). Two rules of HaTi's own, written here because the packages that carry them elsewhere
 * (typescript-eslint's no-floating-promises needs the type checker over every file; eslint-plugin-promise is not
 * installed) would be a new dependency for two small checks — these read the code the same way, with no types.
 *
 *   hati/no-silent-catch      a `catch` must USE what it caught — pass it on, reply with it, log it (hatiQuiet,
 *                             srvFailLog) — or throw. A catch holding only a comment saying why is still silent; so is
 *                             `catch (e) { return null; }` and `void e`. The same for `.catch(handler)`.
 *   hati/no-floating-promise  a promise nobody waits for: a call to an async function (declared in the file, or one
 *                             of the app's own async globals) or a `.then`/`.finally` chain with no rejection handler,
 *                             standing alone as a statement. Await it, return it, or end it in `.catch(e => …)`.
 *
 * With no-empty (allowEmptyCatch: false) beside them, for server/ and js/. audit-tests/rule10-no-silent-errors.test.js
 * stages each fault and holds the real code at zero. */
const APP_ASYNC = new Set();
(function asyncNames(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { asyncNames(full); continue; }
    if (!entry.name.endsWith('.js')) continue;
    let src;
    try { src = fs.readFileSync(full, 'utf8'); } catch (e) { throw new Error('eslint.config.js could not read ' + full + ': ' + e.message); }
    for (const m of src.matchAll(/^async\s+function\s*([A-Za-z_$][\w$]*)/gm)) APP_ASYNC.add(m[1]);
  }
})(path.join(__dirname, 'js'));
function r10Throws(node) {
  let hit = false;
  (function walk(n) {
    if (hit || !n || typeof n.type !== 'string') return;
    if (n.type === 'ThrowStatement') { hit = true; return; }
    if (/Function/.test(n.type)) return;
    for (const k of Object.keys(n)) {
      if (k === 'parent') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    }
  })(node);
  return hit;
}
function r10Uses(context, owner, param) {
  if (!param) return false;
  if (param.type !== 'Identifier') return true;
  return context.sourceCode.getDeclaredVariables(owner).filter(v => v.name === param.name)
    .some(v => v.references.some(r => r.isRead() && !(r.identifier.parent.type === 'UnaryExpression' && r.identifier.parent.operator === 'void')));
}
/* THE PLACES OLDER TESTS HOLD AS THEY ARE (Blocked – needs owner). Some existing tests read the source and pin a
 * place's exact words (`catch (_) {}`, `.catch(() => {})`, a bare call); changing those words turns the test red, and
 * the round may not edit an existing test. Each such place is named in test/rule10-blocked-known.json — file, rule,
 * the function it sits in, its words, how many, and the tests that hold it — and only those are let through. The list
 * ONLY SHRINKS: audit-tests/rule10-no-silent-errors.test.js fails on an entry whose place is gone or fixed, and on a
 * count above what it says; a new silent place anywhere, or one more in a named function, is an error. */
const R10_BLOCKED = (() => {
  const file = path.join(__dirname, 'test', 'rule10-blocked-known.json');
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch (e) { throw new Error('eslint.config.js could not read ' + file + ': ' + e.message); }
  return JSON.parse(raw).blocked;
})();
function r10Where(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (n.type === 'FunctionDeclaration' && n.id) return n.id.name;
    if (/Function/.test(n.type)) {
      const p = n.parent;
      if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') return p.id.name;
      if (p && (p.type === 'Property' || p.type === 'MethodDefinition') && p.key && p.key.type === 'Identifier') return p.key.name;
      if (p && p.type === 'AssignmentExpression' && p.left.type === 'MemberExpression' && !p.left.computed) return p.left.property.name;
    }
  }
  return '(top)';
}
function r10KeyOf(context, node, rule) {
  const at = node.type === 'BlockStatement' && node.parent && node.parent.type === 'CatchClause' ? node.parent : node;
  return { file: path.relative(__dirname, context.filename).split(path.sep).join('/'), rule, where: r10Where(at),
    text: context.sourceCode.getText(at).replace(/\s+/g, ' ').trim() };
}
/* report(), through the blocked list: each entry lets through at most its count, per file, per run */
function r10Report(context, used, rule, d) {
  const k = r10KeyOf(context, d.node, rule);
  const hit = R10_BLOCKED.find(b => b.file === k.file && b.rule === k.rule && b.where === k.where && b.text === k.text);
  if (hit) {
    const id = R10_BLOCKED.indexOf(hit);
    used.set(id, (used.get(id) || 0) + 1);
    R10_SEEN.set(id, (R10_SEEN.get(id) || 0) + 1);
    if (used.get(id) <= hit.count) return;
  }
  context.report(d);
}
/* how many places each entry met, in this process (the audit test reads it: an entry meeting fewer than its count
   is a place fixed or gone, and the list must shrink to match) */
const R10_SEEN = new Map();
const R10_CORE_NO_EMPTY = require('eslint/use-at-your-own-risk').builtinRules.get('no-empty');
const HATI_PLUGIN = { rules: {
  'no-silent-catch': {
    meta: { type: 'problem', messages: {
      clause: 'This catch swallows what it caught. Use it (pass it on, reply with it, or log it with hatiQuiet / srvFailLog) or throw — a comment alone does not say it to anyone (Rule 10).',
      handler: 'This .catch handler swallows the rejection. Take the error and log it with hatiQuiet / srvFailLog, or rethrow (Rule 10).' } },
    create(context) {
      const used = new Map();
      const report = d => r10Report(context, used, 'hati/no-silent-catch', d);
      return {
        CatchClause(node) {
          if (r10Uses(context, node, node.param) || r10Throws(node.body)) return;
          report({ node, messageId: 'clause' });
        },
        CallExpression(node) {
          const c = node.callee;
          if (c.type !== 'MemberExpression' || c.computed || c.property.name !== 'catch' || node.arguments.length !== 1) return;
          const fn = node.arguments[0];
          if (!/Function/.test(fn.type)) return;
          if (r10Uses(context, fn, fn.params[0]) || (fn.body.type === 'BlockStatement' && r10Throws(fn.body))) return;
          report({ node, messageId: 'handler' });
        },
      };
    },
  },
  'no-floating-promise': {
    meta: { type: 'problem', messages: {
      floating: 'A promise nobody waits for: await it, return it, or end it in .catch(e => hatiQuiet(…, e)) — its failure would go unheard (Rule 10).' } },
    create(context) {
      const used = new Map();
      const inApp = /[\\/]js[\\/]/.test(context.filename);
      const isAsyncDef = v => v.defs.some(d => (d.type === 'FunctionName' && d.node.async)
        || (d.type === 'Variable' && d.node.init && /Function/.test(d.node.init.type) && d.node.init.async));
      function floats(e) {
        if (e.type !== 'CallExpression') return false;
        const c = e.callee;
        /* the LAST link decides: .catch handles; .then(ok, fail) handles; .then(ok) can still reject (and ok can
           throw); .finally passes a rejection through, so the link before it decides */
        if (c.type === 'MemberExpression' && !c.computed && (c.property.name === 'then' || c.property.name === 'finally')) {
          for (let x = e; ;) {
            const p = x.callee.property.name;
            if (p === 'catch') return false;
            if (p === 'then') return x.arguments.length < 2;
            const o = x.callee.object;
            if (p === 'finally' && o.type === 'CallExpression' && o.callee.type === 'MemberExpression' && !o.callee.computed) { x = o; continue; }
            return true;
          }
        }
        if (c.type === 'Identifier') {
          const ref = context.sourceCode.getScope(c).references.find(r => r.identifier === c);
          if (ref && ref.resolved && ref.resolved.defs.length) return isAsyncDef(ref.resolved);
          return inApp && APP_ASYNC.has(c.name);
        }
        return inApp && c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier'
          && c.object.name === 'window' && APP_ASYNC.has(c.property.name);
      }
      return {
        ExpressionStatement(node) { if (floats(node.expression)) r10Report(context, used, 'hati/no-floating-promise', { node, messageId: 'floating' }); },
      };
    },
  },
  /* ESLint's own no-empty with allowEmptyCatch: false, run as it is — its reports on an empty catch pass the blocked list */
  'no-empty': {
    meta: { ...R10_CORE_NO_EMPTY.meta, defaultOptions: [{ allowEmptyCatch: false }] },
    create(context) {
      const used = new Map();
      const through = Object.create(context, {
        options: { value: [{ allowEmptyCatch: false }] },
        /* only the empty CATCH bodies: every other empty block is ESLint's own no-empty, configured beside it */
        report: { value: d => { if (d.node && d.node.parent && d.node.parent.type === 'CatchClause') r10Report(context, used, 'hati/no-empty', d); } },
      });
      return R10_CORE_NO_EMPTY.create(through);
    },
  },
} };
HATI_PLUGIN.blocked = { list: R10_BLOCKED, seen: R10_SEEN };

/* THE RULES. Each one answers "will this misbehave when it runs?" */
const BUG_RULES = {
  'no-undef': 'error',              // a name nothing defines — the reason this file exists
  'no-const-assign': 'error',       // writing to something declared unchangeable
  'no-func-assign': 'error',        // a function quietly overwritten
  'no-dupe-keys': 'error',          // {a:1, a:2} — the first is silently discarded
  'no-dupe-args': 'error',
  'no-dupe-class-members': 'error',
  'no-dupe-else-if': 'error',
  'no-duplicate-case': 'error',
  'no-unreachable': 'error',        // code after a return: dead, and usually meant to run
  'no-fallthrough': 'error',
  'no-cond-assign': 'error',        // if (a = b) when if (a === b) was meant
  'no-self-compare': 'error',
  'no-self-assign': 'error',
  'no-sparse-arrays': 'error',
  'no-unsafe-negation': 'error',
  'no-unsafe-finally': 'error',
  'no-compare-neg-zero': 'error',
  'no-constant-binary-expression': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
  'getter-return': 'error',
  'no-obj-calls': 'error',
  'no-import-assign': 'error',
  'no-new-native-nonconstructor': 'error',
  'require-yield': 'error',
  /* STRICT COMPARISONS (security round 2, Rule 3, 7 Dec 2026). A loose `==` guesses a conversion, so different
     values count as equal ("0" == 0, "" == 0, "1" == true): a status, a role, an id or an amount compared that way
     can pass a check it should fail. `===` and `!==` only. The ONE loose form kept is `== null` / `!= null`, the
     deliberate "null or undefined" check; `== undefined` is not that form and is refused like any other. A value
     that arrives as text (a request body, a form box) is converted on purpose (`Number(x)`, `String(id)`) and then
     compared strictly. The audit test audit-tests/rule3-strict-equality.test.js proves a new `==` fails the lint. */
  'eqeqeq': ['error', 'always', { null: 'ignore' }],
  /* A WARNING, NOT AN ERROR, AND THE DIFFERENCE IS DELIBERATE. Everything above
     is a bug: it will misbehave when it runs, so it stops the build. A local
     that nobody reads is untidy — it does not misbehave, it just sits there.
     Making it an error would have put this whole check in the red on the day it
     shipped over 65 pre-existing ones, and a check that is red on arrival is a
     check people learn to scroll past. So they are printed on every run, and
     the count is a tidy-up list; the alarm is reserved for the rules that mean
     something is actually broken.
     Locals only: a top-level function that no OTHER file calls is still called
     from index.html or a data- attribute, so flagging globals here would report
     the whole app as dead code. */
  'no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
};

module.exports = [
  /* vendor/ is third-party bytes, never edited and never swept by our own checks (vendor/README.md) */
  /* js/aimd.js is app code (the model's markdown, escaped) and is read like the rest (security round 2, Rule 3): it
     parses and passes every rule; it used to be left out as "binary-ish" because it holds a literal NUL marker. */
  { ignores: ['node_modules/**', 'coverage/**', 'prototype/**', 'test/chromium/shots/**', 'vendor/**'] },

  /* The app: plain scripts in a browser, sharing one global namespace. */
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: {
        ...browserGlobals,
        ...APP_GLOBALS,
        /* Several files close with `if (typeof module !== 'undefined') module.exports = …`
           so the node tests can require them directly. Both shells, one file. */
        module: 'writable', exports: 'writable', require: 'readonly',
      },
    },
    rules: BUG_RULES,
  },

  /* THE FIVE FILES THAT REALLY ARE MODULES. js/app.js imports every other file
     in load order, and four of the views carry an import or an export of their
     own; the rest are plain scripts. Read as a script, an `import` line is a
     parse error and the whole file goes unchecked — which is how the largest
     entry point in the app was being skipped entirely. Their globals are the
     same: the imports are for load ORDER and side effects, and the names still
     travel between files on window. */
  {
    files: ['js/app.js', 'js/negotiation.js', 'js/views/contract.js',
            'js/views/settings.js', 'js/views/migration.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...browserGlobals, ...APP_GLOBALS, module: 'writable', exports: 'writable' },
    },
    rules: BUG_RULES,
  },

  /* The server and the tests: node, and they say what they need with require.
   *
   * THE TESTS GET THE PAGE'S GLOBALS TOO, and that is not laziness. A browser
   * harness in test/chromium is a node script whose middle is browser code —
   * `page.evaluate(() => document.querySelector(…))` — and the names inside
   * that callback resolve in the PAGE, where document, window and every app
   * global are real. Read as plain node, those callbacks reported 2,828
   * undefined names that are all perfectly defined where they actually run.
   * A checker that cries wolf 2,828 times is one nobody reads.
   */
  {
    files: ['server/**/*.js', 'test/**/*.js', 'probe2.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: {
        ...browserGlobals,
        ...APP_GLOBALS,
        /* The harnesses park the contract under test on the page as
           window.CONTRACT and then read it by its bare name inside evaluate. */
        CONTRACT: 'writable',
        require: 'readonly', module: 'writable', exports: 'writable',
        __dirname: 'readonly', __filename: 'readonly', process: 'readonly',
        Buffer: 'readonly', console: 'readonly', global: 'writable',
        setTimeout: 'readonly', clearTimeout: 'readonly',
        setInterval: 'readonly', clearInterval: 'readonly', setImmediate: 'readonly',
        URL: 'readonly', URLSearchParams: 'readonly', TextEncoder: 'readonly',
        TextDecoder: 'readonly', AbortController: 'readonly',
        /* AbortSignal is node's own global beside AbortController (it is what
           carries AbortSignal.timeout); without it the server's own bounded
           fetch reads as two undefined names. */
        AbortSignal: 'readonly', fetch: 'readonly',
        structuredClone: 'readonly', queueMicrotask: 'readonly', performance: 'readonly',
      },
    },
    rules: BUG_RULES,
  },

  /* The security proofs and the restore script are code too: the same strict comparisons (Rule 3). */
  {
    files: ['audit-tests/**/*.js', 'scripts/**/*.js'],
    rules: { 'eqeqeq': ['error', 'always', { null: 'ignore' }] },
  },

  /* NO `var` (security round 2, Rule 5 / E14, 7 Dec 2026: "a code rule bans any and var"). `let` and `const` only, in
     the server and the app. ONE FILE IS LEFT AS IT IS, AND SAID: js/components.js declares a handful of shared
     page globals with `var X = (typeof X !== 'undefined' && X) || …` on purpose, so the file can be loaded a second
     time into the same page without throwing; turning those into `let` changes what a second load does, which is
     the owner's call (reported, not done). The type check bans `any` in the files it checks (tsconfig.json, the
     audit test rule5-e14). */
  {
    files: ['server/**/*.js', 'js/**/*.js'],
    ignores: ['js/components.js'],
    rules: { 'no-var': 'error' },
  },

  /* RULE 10 (security round 2, 7 Dec 2026): no error swallowed silently — see HATI_PLUGIN above. */
  {
    files: ['server/**/*.js', 'js/**/*.js'],
    plugins: { hati: HATI_PLUGIN },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],   // every other empty block; an empty CATCH is hati/no-empty's
      'hati/no-empty': ['error', { allowEmptyCatch: false }],
      'hati/no-silent-catch': 'error',
      'hati/no-floating-promise': 'error',
    },
  },
];
