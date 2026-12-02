'use strict';
/* f1398 — THE BOOK OF MARKS: EVERY SMALL PICTURE HaTi DRAWS IS ITS OWN, THE SAME ON EVERY DEVICE (owner, 2 Dec 2026:
   "the symbols for each functionality which will be specific to hati and not andriod or apple. I need one source of
   truth for the ones attached in the image and all others on hati"; shown four sets on the jump window, "yes" to
   Fluent flat).
   (1) ONE BOOK: js/marks.js names every picture and the emoji it stands for; the pages', areas', rows' and likes' marks
       are names in it; vendor/marks-fluent-flat-<n>.js carries exactly those pictures, and index.html and the test
       harnesses load that file before the app
   (2) NO EMOJI ANYWHERE ELSE: no colour emoji — written, as an HTML number or as a \u escape — in a string, a template
       or the page outside the book (a comment is not drawn and may quote one); the server writes the six likes' stored
       keys only, and they are the book's
   (3) the check bites: an emoji, an HTML number and an escape put into a source are each found
   (4) THE ONE DRAWER: markHtml draws the picture inline, the same for a name and for its emoji, hidden from a screen
       reader (the words beside it carry the meaning), and nothing for a name the book does not hold
   (5) a text symbol (an arrow, a tick, a warning sign) asks for its text face, never the device's colour picture */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const espree = require('espree');

const ROOT = path.join(__dirname, '..');
const R = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MARKS = R('js/marks.js'), HTML = R('index.html');
const ART_FILE = (MARKS.match(/const MARK_ART_SRC = '([^']+)'/) || [])[1];

function book(){
  const g = { window: {} }; g.window = g;
  new Function('window', 'globalThis', R(ART_FILE))(g, g);
  new Function('window', 'globalThis', MARKS)(g, g);
  return g;
}

/* a colour emoji: a character drawn as a picture by default, or any pictograph asked for as one (U+FE0F) — read after
   its escapes (\u2764\uFE0F, \u{1F44D}) and HTML numbers (&#128274;) are turned back into the characters they write */
const PIC = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu;
const cp = n => { try { return String.fromCodePoint(n); } catch (_){ return ''; } };
const decoded = text => String(text)
  .replace(/\\u\{([0-9a-f]+)\}/gi, (m, h) => cp(parseInt(h, 16)))
  .replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => cp(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (m, d) => cp(+d));
const picsIn = text => decoded(text).match(PIC) || [];
/* what a JS file DRAWS or SENDS: its strings and templates, never its comments */
function picsInJs(src){
  let toks;
  try { toks = espree.tokenize(src, { ecmaVersion: 'latest', sourceType: 'module', loc: true }); }
  catch (_){ toks = espree.tokenize(src, { ecmaVersion: 'latest', sourceType: 'script', loc: true }); }
  const out = [];
  for (const t of toks) if (/String|Template/.test(t.type)) for (const p of picsIn(t.value)) out.push(t.loc.start.line + ': ' + p);
  return out;
}
const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d =>
  d.isDirectory() ? walk(dir + '/' + d.name) : d.name.endsWith('.js') ? [dir + '/' + d.name] : []);

test('f1398 (1) one book: every mark a picture in it, the pictures exactly the book\'s, loaded before the app', () => {
  assert.ok(ART_FILE && /^vendor\/marks-fluent-flat-\d+\.js$/.test(ART_FILE), 'the book names its picture file');
  const g = book();
  const names = Object.keys(g.MARK_EMOJI);
  assert.ok(names.length >= 70, 'the book holds HaTi\'s marks (' + names.length + ')');
  assert.deepEqual(Object.keys(g.MARK_ART).sort(), [...names].sort(), 'the picture file carries exactly the book\'s pictures');
  for (const n of names) assert.match(g.MARK_ART[n], /^<(g|path)\b/, n + ' is a drawing');
  const used = [...Object.values(g.MARK_PAGE), ...Object.values(g.MARK_AREA), ...Object.values(g.MARK_ROW), ...g.MARK_LIKES];
  assert.deepEqual(used.filter(n => !g.MARK_EMOJI[n]), [], 'every page, area, row and like wears a picture the book holds');
  assert.equal(new Set(Object.values(g.MARK_EMOJI)).size, names.length, 'one picture for one emoji');
  /* index.html: the picture file as a classic script, BEFORE the app's modules, so the first frame has its marks */
  const at = HTML.indexOf('<script src="' + ART_FILE + '"></script>'), app = HTML.indexOf('<script type="module" src="js/app.js">');
  assert.ok(at > 0 && at < app, 'index.html loads the pictures before the app');
  assert.match(R('js/app.js'), /^import '\.\/marks\.js';/m, 'the app loads the book');
  for (const h of ['test/world.js', 'test/portalworld.js']) {
    const s = R(h); assert.ok(s.indexOf("'" + ART_FILE + "'") > 0 && s.indexOf("'" + ART_FILE + "'") < s.indexOf("'js/marks.js'"), h + ' loads the pictures, then the book');
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'test/chromium')).filter(f => f.endsWith('.html'))) {
    const s = R('test/chromium/' + f);
    if (/js\/(components|views\/negotiation)\.js/.test(s)) assert.ok(s.includes(ART_FILE) && s.includes('js/marks.js'), f + ' loads the book');
  }
  assert.match(R('vendor/fluent-emoji.LICENSE.txt'), /MIT License[\s\S]*Copyright \(c\) Microsoft Corporation/, 'the licence travels with the pictures');
  assert.match(R('vendor/README.md'), new RegExp(ART_FILE.replace('vendor/', '').replace(/[.]/g, '\\.')), 'vendor/README.md says where they came from');
});

test('f1398 (2) no colour emoji outside the book — in js/, index.html or the server', () => {
  const found = [];
  for (const f of [...walk('js'), ...walk('server')]) {
    if (f === 'js/marks.js') continue;
    const src = R(f);
    if (!/[←-⯿\u{1F000}-\u{1FAFF}]|&#|\\u/u.test(src)) continue;
    for (const hit of picsInJs(src)) found.push(f + ':' + hit);
  }
  /* index.html: what is not a comment (the markup, its styles, its inline scripts) */
  const page = HTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const p of picsIn(page)) found.push('index.html: ' + p);
  /* the server writes the six likes' STORED keys and nothing else, and they are the book's */
  const S = R('server/server.js'), line = (S.match(/^const NOTE_REACTIONS = \[[^\n]*\];$/m) || [''])[0];
  assert.ok(line, 'the server\'s list of likes is there');
  const keys = new Function('return ' + line.replace(/^const NOTE_REACTIONS = /, '').replace(/;$/, ''))();
  assert.deepEqual(keys, book().MARK_LIKE_KEYS, 'the likes the server stores are the book\'s six, in its order');
  const rest = found.filter(h => !(h.startsWith('server/server.js:') && S.split('\n')[+h.split(':')[1] - 1] === line));
  assert.deepEqual(rest, [], 'every mark is drawn by the book (js/marks.js), never a device emoji');
});

test('f1398 (3) the check bites: an emoji, an HTML number and an escape are each found', () => {
  assert.equal(picsInJs("const a = '📄 Contracts';").length, 1, 'a written emoji');
  assert.equal(picsInJs('const b = `<b>&#128274; Internal</b>`;').length, 1, 'an HTML number');
  assert.equal(picsInJs("const c = ['\\u{1F44D}', '\\u2764\\uFE0F'];").length >= 1, true, 'an escape');
  assert.equal(picsInJs("/* 📄 a comment may quote one */ const d = 'Contracts ↩ ✓ ▶';").length, 0, 'a comment, and a text symbol, are not a picture');
});

test('f1398 (4) the one drawer: a picture inline, the same for a name and its emoji, hidden from a screen reader', () => {
  const g = book();
  const a = g.markHtml('page-facing-up'), b = g.markHtml('📄');
  assert.equal(a, b, 'a name and its emoji draw the same mark');
  assert.match(a, /^<svg class="hm" viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-mark="page-facing-up"><g /);
  assert.equal(g.markHtml('red-heart'), g.markHtml('❤'), 'a stored like, with or without its picture selector, is the book\'s');
  assert.equal(g.markHtml('no-such-mark'), '', 'a name the book does not hold draws nothing');
  assert.match(g.markHtml('bell', 'x'), /class="hm x"/);
  assert.equal(g.markPageHtml('contracts'), g.markHtml(g.MARK_PAGE.contracts));
  /* the sizes follow the words around a mark, as an emoji did */
  assert.match(HTML, /svg\.hm\{display:inline-block;width:1\.15em;height:1\.15em;vertical-align:-\.2em;flex:none;overflow:visible\}/);
});

test('f1398 (5) a text symbol asks for its text face, on the page and in the standalone report', () => {
  assert.match(HTML, /\n {2}html\{font-variant-emoji:text\}\n/);
  assert.match(R('js/views/healthreport.js'), /body\{[^}]*font-variant-emoji:text;/);
});
