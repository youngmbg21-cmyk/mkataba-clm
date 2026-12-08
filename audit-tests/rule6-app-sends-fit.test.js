/* SECURITY ROUND 2 — RULE 6, THE APP'S OWN REQUESTS FIT THE SHAPE BOOK (8 Dec 2026).
   GitHub's browser checks on the round's pull request found the page's own deep read (POST /api/ai/breakdown) and
   playbook check (POST /api/ai/playbook) refused 400: the shape book typed `role` as text, but the page sends our side
   as a small record — ourSideOf(c) in js/payterms.js, { pays, nda } — and the server reads it so (readRoleClean).
   RED at 04a8c3e (400 "“role” is not the right kind of value here"); GREEN once both routes type it 'obj'. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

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
});
