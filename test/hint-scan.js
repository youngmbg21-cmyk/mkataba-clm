/* THE BOXES WITHOUT HINT WORDS, COUNTED PER FILE (owner, 1 Dec 2026, item 2: "maybe grey words inside telling you
   what needs to go there" — option A, every empty box a hint). A box a person types in (an <input> of a typing
   kind, or a <textarea>) carries a placeholder, or a data-ph its date face says, or an aria-hidden copy. Read off
   the source, comments stripped; used by f1360 against test/hint-known.json, which only shrinks. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const NOT_TYPED = /\btype\s*=\s*["'](?:hidden|checkbox|radio|file|range|color|submit|button|reset|image)["']/i;
function filesOf(){
  const out = [];
  for (const d of ['js', 'js/views']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (f.endsWith('.js')) out.push(d + '/' + f);
  return out.filter(f => !/i18n\.js$|^js\/vendor/.test(f));
}
function hintless(src){
  const s = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const tags = s.match(/<(?:input|textarea)\b[^>]*>/gi) || [];
  return tags.filter(t => !NOT_TYPED.test(t) && !/\bplaceholder\s*=|\bdata-ph\s*=|\$\{ph\}|\$\{\s*ph\s*\}|aria-hidden\s*=\s*["']true["']|\breadonly\b|\bdisabled\b/i.test(t)).length;
}
function scan(){ const r = {}; for (const f of filesOf()){ const n = hintless(fs.readFileSync(path.join(ROOT, f), 'utf8')); if (n) r[f] = n; } return r; }
module.exports = { scan, hintless };
if (require.main === module) process.stdout.write(JSON.stringify(scan(), null, 1) + '\n');
