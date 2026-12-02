/* THE WORDS A CHAPTER CLAIMS ARE WORDS IT SAYS (f1395). One reader for the test and for making its known list:
   every trigger word of every chapter, in each language, either appears in that chapter's own text (its title, what,
   when, where, steps, tip, with every {ui:…} label read as the screen's word), or it is a mismatch. */
const fs = require('node:fs');
const path = require('node:path');
const H = require('../js/handbook.js');
const I18N = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
const DICT = { en: {}, sv: {} };
for (const m of I18N.matchAll(/\n    ([a-z][a-z0-9_]*): (['"])((?:\\.|(?!\2).)*)\2,/g)){
  const k = m[1], v = m[3].replace(/\\(.)/g, '$1');
  if (!(k in DICT.en)) DICT.en[k] = v; else if (!(k in DICT.sv)) DICT.sv[k] = v;
}
const word = (kind, key, lang) => kind === 'ui' ? (DICT[lang][key] || DICT.en[key] || key) : key;
const plain = (v, lang) => v == null ? '' : typeof v === 'string' ? H.hbkPlainOf(v, lang, word) : H.hbkPlainOf(v, lang, word);
function chapterText(c, lang){
  const parts = [c.title, c.eyebrow, c.what, c.tip].concat(c.when || [], c.how || [], (c.how || []).map(s => s && s.short), (c.path || []).filter(p => typeof p !== 'string'));
  return parts.map(p => plain(p, lang)).join(' ').toLowerCase();
}
/* a word is said when each of its parts (3+ letters) begins a word of the chapter, its ending forgiven */
function said(w, text){
  return String(w).toLowerCase().split(/[\s/]+/).filter(x => x.length >= 3).every(x => {
    const st = x.length > 5 ? x.slice(0, -2) : x;
    let at = text.indexOf(st);
    while (at >= 0){ if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return true; at = text.indexOf(st, at + 1); }
    return false;
  });
}
function unsaidWords(){
  const out = [];
  for (const c of H.HANDBOOK_CHAPTERS) for (const lang of ['en', 'sv']){
    const t = chapterText(c, lang);
    for (const w of (c.words && c.words[lang]) || []) if (!said(w, t)) out.push(`${c.k}|${lang}|${w}`);
  }
  return out;
}
module.exports = { unsaidWords, said, chapterText };
