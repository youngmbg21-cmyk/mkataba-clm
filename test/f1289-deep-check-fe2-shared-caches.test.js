/* FRESH EYES ON THE ROUND 4 FIXES (29 Nov 2026). Run: node --test test/f1289-deep-check-fe2-shared-caches.test.js
   Two caches shared by every reader, keyed differently or not at all by money rights:
   1. Discover (POST /api/ai/column) keeps ONE answer per question per contract under the WHOLE record's fingerprint
      (colWording `text`), whoever asked. A money reader's answer, read off the record's money blank, is then served
      from the cache to a reader without money rights — the figure reaches them without any model call.
   2. The brief (POST /api/ai/brief) now hashes the money-free body for a no-money reader and the whole body for
      everyone else, but keeps ONE brief per contract: the two readers overwrite each other, the cache is never hit
      across them, and a money reader is left holding a brief the model wrote without the record's money. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
let h, W;
const WORDS = ('The Supplier shall deliver goods to the Buyer\'s coastal outlets on the days agreed in writing, '
  + 'and the Buyer shall pay each invoice within thirty days of receipt. ').repeat(3);
before(async () => {
  h = await startHati(); W = await seedWorkspace(h);
  /* the model answers what the DOCUMENT it was handed says about the value: the record's 78000000 where present */
  h.ai.answerWith((tool, body) => {
    if (tool !== 'column_answers') return null;
    const msg = String(((body.messages || [])[0] || {}).content || '');
    const doc = msg.split('DOCUMENT:\n')[1] || '';
    const fig = (doc.match(/78000000/) || [''])[0];
    return { answers: [{ q: 1, found: !!fig, answer: fig ? 'KES ' + fig : '', detail: '', tone: 'none', why: 'stub', quote: '', clause: '', verdict: '' }] };
  });
});
after(async () => { await h.stop(); });

test('a money reader\'s cached Discover answer is not served to a reader without money rights', async () => {
  const body = { question: 'What is the contract value?', ids: ['MK-B2'], texts: { 'MK-B2': WORDS } };
  /* FIXED (29 Nov 2026): Discover reads the paper with our record's money taken out for EVERYONE, so no kept answer
     carries a figure that is only on our record — the admin's read no longer finds 78000000 either */
  const a = await W.admin.json('/api/ai/column', { method: 'POST', body });
  assert.ok(a && !a.error, 'control: the admin\'s read ran ' + JSON.stringify(a).slice(0, 160));
  assert.doesNotMatch(JSON.stringify(a), /78000000/, 'the read was handed our record\'s figure');
  const n = await W.novalues.json('/api/ai/column', { method: 'POST', body });
  assert.doesNotMatch(JSON.stringify(n), /78[,. ]?000[,. ]?000/, 'the cached answer carried the figure to a reader without money rights');
});

test('the brief\'s cache holds across a reader with and a reader without money rights', async () => {
  h.ai.reset();
  await W.admin.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-A1' } });
  await W.novalues.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-A1' } });
  const again = await W.admin.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-A1' } });
  assert.equal(again.cached, true, 'the admin\'s brief was rewritten after a no-money reader pressed (' + h.ai.calls.length + ' model calls for one contract)');
});
