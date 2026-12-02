'use strict';
/* THE BOOK OF MARKS' PICTURES — how vendor/marks-fluent-flat-<n>.js is written (owner, 2 Dec 2026).
   The book (js/marks.js) names every picture HaTi draws; this tool copies exactly those pictures, as they are,
   from Microsoft's Fluent Emoji (flat), MIT licence, by way of the Iconify package that carries them as SVG:
     npm pack @iconify-json/fluent-emoji-flat@1.2.6     (then untar it)
     node test/marks-build.js <the untarred folder>/package <n>
   It writes vendor/marks-fluent-flat-<n>.js. vendor/ is cached hard and never edited in place, so a new or
   changed picture is a NEW number: raise MARK_ART_SRC's number in index.html and the test harnesses with it. */
const fs = require('node:fs');
const path = require('node:path');
const pkg = process.argv[2], n = process.argv[3];
if (!pkg || !n) { console.error('usage: node test/marks-build.js <iconify package dir> <version number>'); process.exit(1); }
const icons = JSON.parse(fs.readFileSync(path.join(pkg, 'icons.json'), 'utf8'));
const ROOT = path.join(__dirname, '..');
const M = fs.readFileSync(path.join(ROOT, 'js/marks.js'), 'utf8');
const i = M.indexOf('const MARK_EMOJI = {'), j = M.indexOf('\n};', i);
const names = [...M.slice(i, j).matchAll(/^\s*'([a-z0-9-]+)':/gm)].map(m => m[1]);
const out = {};
for (const k of names) {
  const ic = icons.icons[k] || (icons.aliases && icons.aliases[k] && icons.icons[icons.aliases[k].parent]);
  if (!ic) { console.error('no picture named ' + k + ' in the package'); process.exit(1); }
  if ((ic.width || icons.width) !== 32 || (ic.height || icons.height) !== 32) { console.error(k + ' is not 32 by 32'); process.exit(1); }
  if (/\bid=|url\(#/.test(ic.body)) { console.error(k + ' carries an id: it cannot be drawn twice on one page'); process.exit(1); }
  out[k] = ic.body;
}
const body = Object.entries(out).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n');
const file = path.join(ROOT, 'vendor', 'marks-fluent-flat-' + n + '.js');
fs.writeFileSync(file, `/* HaTi's marks: the pictures js/marks.js names, copied as they are from Fluent Emoji (flat),
   Copyright (c) Microsoft Corporation, MIT licence (vendor/fluent-emoji.LICENSE.txt), by way of
   @iconify-json/fluent-emoji-flat@1.2.6. Written by test/marks-build.js; never edited by hand. Each is the inside
   of a 32 by 32 <svg>. A classic script, loaded before the app so the first frame has its pictures. */
(function (g) {
var MARK_ART = {
${body}
};
g.MARK_ART = MARK_ART;
if (typeof module !== 'undefined' && module.exports) module.exports = MARK_ART;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log('wrote ' + path.relative(ROOT, file) + ': ' + names.length + ' pictures, ' + fs.statSync(file).size + ' bytes');
