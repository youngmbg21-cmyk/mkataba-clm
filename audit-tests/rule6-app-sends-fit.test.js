/* SECURITY ROUND 2 — RULE 6, THE APP'S OWN REQUESTS FIT THE SHAPE BOOK (8 Dec 2026).
   GitHub's browser checks on the round's pull request found the page's own deep read (POST /api/ai/breakdown) and
   playbook check (POST /api/ai/playbook) refused 400: the shape book typed `role` as text, but the page sends our side
   as a small record — ourSideOf(c) in js/payterms.js, { pays, nda } — and the server reads it so (readRoleClean).
   RED at 04a8c3e (400 "“role” is not the right kind of value here"); GREEN once both routes type it 'obj'.
   The same checks then found the Explorer's every question refused (400 "HaTi does not take “sent” here"): the page
   sent a count the route never reads. The page no longer sends it, and the last test here reads EVERY request the page
   writes (js/, a literal body or one built just above the call) against the shape book, so a field the server will not
   take is caught in the node suite, not only by the browser checks. RED at 9be6059 (intelligence.js: sent). */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ROOT = path.join(__dirname, '..');

/* the shape book, read off the server's own source */
function shapeBook() {
  const S = read('server/server.js');
  const i0 = S.indexOf('const BODY_SHAPES = {'), i1 = S.indexOf('\n};', i0);
  // eslint-free literal: only strings, objects and the names of kinds
  const book = new Function('return (' + S.slice(i0 + 'const BODY_SHAPES = '.length, i1 + 2) + ')')();
  return Object.keys(book).map(k => { const [m, p] = k.split(' ');
    return { m, p, re: new RegExp('^' + p.replace(/:[a-zA-Z]+/g, '[^/]+') + '$'), shape: book[k] }; });
}
/* the text of the balanced bracket that opens at t[i] */
function balanced(t, i) {
  let depth = 0, str = null;
  for (let j = i; j < t.length; j++) { const c = t[j];
    if (str) { if (c === '\\') { j++; continue; } if (c === str) str = null; continue; }
    if (c === '"' || c === "'" || c === '`') { str = c; continue; }
    if ('{(['.includes(c)) depth++; else if ('})]'.includes(c)) { depth--; if (!depth) return t.slice(i, j + 1); } }
  return null;
}
/* the names an object literal gives at its top level (spreads and computed names are not names) */
function topKeys(o) {
  const inner = o.slice(1, -1).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const keys = []; let depth = 0, str = null, start = true;
  for (let j = 0; j < inner.length; j++) { const c = inner[j];
    if (str) { if (c === '\\') { j++; continue; } if (c === str) str = null; continue; }
    if (c === '"' || c === "'" || c === '`') { str = c; if (!depth) start = false; continue; }
    if ('{(['.includes(c)) { if (!depth) start = false; depth++; continue; }
    if ('})]'.includes(c)) { depth--; continue; }
    if (depth) continue;
    if (c === ',') { start = true; continue; }
    if (start && /\S/.test(c)) { start = false;
      const m = inner.slice(j).match(/^(\.\.\.)?\s*([A-Za-z_$][\w$]*)\s*(:|,|$)/);
      if (m && !m[1]) keys.push(m[2]); } }
  return keys;
}
const pathOf = arg => '/api/' + arg.split('+').map(x => { x = x.trim(); const q = x.match(/^([`'"])(.*)\1$/s); return q ? q[2] : 'x'; }).join('')
  .replace(/^\/?(api\/)?/, '').replace(/\$\{[^}]+\}/g, 'x').replace(/\?.*$/, '').replace(/\/\/+/g, '/x/');
function filesIn(d) { return fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? filesIn(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []); }

describe('Rule 6 — the role the page sends with a read is taken', () => {
  test('the page sends our side as a record { pays, nda } on both doors', () => {
    assert.match(read('js/payterms.js'), /const ourSideOf = c => \(\{ pays: /);
    assert.match(read('js/views/breakdown.js'), /window\.ourSideOf\(live\)/);
    assert.match(read('js/playbook.js'), /role:\(typeof ourSideOf==='function'\)\?ourSideOf\(c\)/);
  });

  test('POST /api/ai/breakdown and /api/ai/playbook take role { pays, nda } — never a 400 for its shape; a text role still is refused', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const text = 'This agreement is made between the parties. '.repeat(10);
      const role = { pays: 'customer', nda: '' };
      for (const [url, body] of [['/api/ai/breakdown', { text, contractId: 'MK-A1', role }], ['/api/ai/playbook', { text, playbook: [], kind: 'msa', role }]]) {
        const r = await W.admin.raw(url, { method: 'POST', body });
        const j = r.json || {};
        assert.notEqual(j.kind, 'shape', url + ' refused the page\'s own role: ' + JSON.stringify(j));
        const bad = await W.admin.raw(url, { method: 'POST', body: { ...body, role: 'admin' } });
        assert.equal(bad.status, 400, url + ' a text role is not the record the route reads');
        assert.equal((bad.json || {}).kind, 'shape');
      }
    } finally { await h.stop(); }
  });

  test('every request the page writes names only fields its route takes (a literal body, or one built just above the call)', () => {
    const book = shapeBook(), wrong = [];
    let seen = 0;
    for (const f of filesIn('js')) { if (/i18n/.test(f)) continue; const t = read(f);
      const re = /\bapi\(([^;]{1,200}?),\s*'(POST|PUT|PATCH|DELETE)'\s*,\s*(\{|[A-Za-z_$][\w$]*\s*[,)])/g; let m;
      while ((m = re.exec(t))) {
        let o = null;
        if (m[3] === '{') o = balanced(t, m.index + m[0].length - 1);
        else { const id = m[3].replace(/\s*[,)]$/, ''); const from = Math.max(0, m.index - 6000), back = t.slice(from, m.index);
          const rx = new RegExp('\\b' + id + '\\s*=\\s*\\{', 'g'); let x, last = null; while ((x = rx.exec(back))) last = x;
          if (last) o = balanced(t, from + last.index + last[0].length - 1); }
        if (!o) continue;
        const p = pathOf(m[1]), route = book.find(r => r.m === m[2] && r.re.test(p));
        if (!route) continue;
        seen++;
        const held = route.shape.$held || {};
        const bad = topKeys(o).filter(k => !(k in route.shape) && !(k in held) && k !== 't');
        if (bad.length) wrong.push(`${f}:${t.slice(0, m.index).split('\n').length} ${route.m} ${route.p} sends ${bad.join(', ')}`);
      } }
    assert.ok(seen > 150, 'the page\'s requests were found: ' + seen);
    assert.deepEqual(wrong, [], 'fields the route does not take');
  });
});
