'use strict';
/* f1333 — DEEP CHECK ROUND 23, FRESH EYES (separate reviewer, 30 Nov 2026): Jambo's honesty, what round 23 missed.
   Each check was red on origin/main (fcb18143b) before its fix.

     FE23-1 · the governance rule rides EVERY instruction that answers a person's own words: the Builder's
              "ask me first" and its section writer (the person's sentence), a read with the reader's own plan,
              and the template recommendation (the person's request) — R23-5's fault in four more places
     FE23-2 · a blanks list cut short is said: the route carries `truncated`, the Builder says it in the section
              instead of the silence that means "nothing to propose"
     FE23-3 · no count of Jambo's reads on the Builder's card ("read 3", "no read")
     FE23-D · DECIDED by Claude's recommendation: an agent the company set to "Leave it to me" is not run by an
              event or the clock — no run, no AI call; Ask me first still runs (the driven half, so a missing
              kick reports rather than passes)

   Run: node --test test/f1333-deep-check-r23-fresh-eyes.test.js */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
const { STRINGS } = require('../js/i18n.js');

const ROOT = path.join(__dirname, '..');
const TB = fs.readFileSync(path.join(ROOT, 'js', 'views', 'templatebuilder.js'), 'utf8');
const MARK = 'GONE THROUGH, NEVER AROUND';
const val = (L, k) => { const d = Object.getOwnPropertyDescriptor(STRINGS[L], k); return d && typeof d.value === 'string' ? d.value : ''; };
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i)); };
const sentText = call => JSON.stringify((call && call.body && call.body.messages) || []) + JSON.stringify((call && call.body && call.body.system) || '');
const tool = (name, input) => [{ type: 'tool_use', id: 'tu_' + name, name, input }];
const LONG = 'The Supplier shall deliver the goods within thirty (30) days of each order. '.repeat(10);

let ai, h, W;
before(async () => {
  ai = await startScriptedAi();
  h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  W = await seedWorkspace(h);
});
after(async () => { if (h) await h.stop(); if (ai) await ai.stop(); });

const post = async (client, url, body) => { try { return await client.json(url, { method: 'POST', body }); } catch (e) { return { failed: e.status || true, body: e.body }; } };

describe('FE23-1 every instruction answering a person carries the governance rule', () => {
  test('the Builder asks first from the person\'s sentence', async () => {
    ai.reset(); ai.script(tool('ask_first', { questions: [] }));
    await post(W.unrestricted, '/api/ai/section', { ask: true, sentence: 'A supply agreement for coffee beans', sections: [{ heading: 'Price' }] });
    assert.equal(ai.calls.length, 1, 'the route asked the provider');
    assert.ok(sentText(ai.calls[0]).includes(MARK));
  });
  test('the Builder writes a section from the person\'s sentence', async () => {
    ai.reset(); ai.script(tool('write_section', { text: 'The Buyer shall pay within thirty (30) days.' }));
    await post(W.unrestricted, '/api/ai/section', { sentence: 'A supply agreement for coffee beans', heading: 'Payment' });
    assert.equal(ai.calls.length, 1);
    assert.ok(sentText(ai.calls[0]).includes(MARK));
  });
  test('a read with the reader\'s own plan', async () => {
    ai.reset(); ai.script(tool('break_down', { head: 'h', sub: 's', regions: [], points: [] }));
    await post(W.unrestricted, '/api/ai/breakdown', { text: LONG, plan: ['Can we leave early without paying?'] });
    assert.equal(ai.calls.length, 1);
    assert.ok(sentText(ai.calls[0]).includes(MARK));
  });
  test('the template recommendation answers the person\'s request', async () => {
    ai.reset(); ai.script(tool('recommend_template', { ranked: [{ id: 't1', reason: 'fits' }], answer: 'Use t1.' }));
    await post(W.unrestricted, '/api/ai/template', { query: 'a supply deal for coffee', templates: [{ id: 't1', name: 'Supply', kind: 'Supply', blurb: 'Supply of goods' }] });
    assert.equal(ai.calls.length, 1);
    assert.ok(sentText(ai.calls[0]).includes(MARK));
  });
});

describe('FE23-2 a blanks list cut short is said', () => {
  test('the route carries the fact', async () => {
    ai.reset();
    ai.script({ content: tool('propose_blanks', { fields: [{ key: 'buyer', label: 'Buyer', type: 'party', find: 'Supplier' }] }), stopReason: 'max_tokens' });
    const r = await post(W.unrestricted, '/api/ai/blanks', { text: LONG });
    assert.equal(r.truncated, true, JSON.stringify(r).slice(0, 200));
  });
  test('the Builder says it where the reader looks, in both books', () => {
    const run = fnBody(TB, 'tbBlanksRun');
    assert.match(run, /d && d\.truncated\) \{ tbTurn\(k, \{ who: 'ai', text: i18t\('tb_blanks_cut'\)/);
    for (const L of ['en', 'sv']) assert.ok(val(L, 'tb_blanks_cut').length > 20, L);
    assert.notEqual(val('en', 'tb_blanks_cut'), val('sv', 'tb_blanks_cut'));
  });
});

describe('FE23-3 the Builder\'s card counts no Jambo reads', () => {
  test('no "read N" or "no read" on the card, in either book', () => {
    assert.doesNotMatch(TB.replace(/\/\*[\s\S]*?\*\//g, ''), /tb_pb_read_n|tb_pb_no_read_short/);
    for (const L of ['en', 'sv']) for (const k of ['tb_pb_read_n', 'tb_pb_no_read_short']) assert.equal(val(L, k), '', `${L} ${k}`);
    for (const L of ['en', 'sv']) for (const k of ['tb_pb_no_read', 'tb_pb_lib_over'])
      assert.doesNotMatch(val(L, k), /no read|ingen förfrågan/i, `${L} ${k}: ${val(L, k)}`);
  });
});

describe('FE23-D "Leave it to me" prepares nothing and spends nothing', () => {
  let ai2, h2, W2, me;
  before(async () => {
    ai2 = await startScriptedAi();
    h2 = await startHati({ ANTHROPIC_BASE_URL: ai2.base, HATI_AGENTS_AUTO: 'on' });
    W2 = await seedWorkspace(h2);
    me = (await W2.admin.json('/api/bootstrap')).me;
  });
  after(async () => { if (h2) await h2.stop(); if (ai2) await ai2.stop(); });
  const theirRound = id => ({ id, name: 'Round ' + id, counterparty: 'Acme', folder: 'proc', status: 'Under Review', owner: { id: me.id, name: me.name },
    clauses: [{ id: 'c1', title: 'Payment', text: 'Pay in 30 days.' }],
    changes: [{ id: 'ch1', clauseId: 'c1', clauseLabel: 'Payment', authorSide: 'counterparty', status: 'pending', oldText: 'Pay in 30 days.', newText: 'Pay in 90 days.', changeType: 'modify' }] });
  const roundRuns = async id => ((await W2.admin.json('/api/agents/status')).agents.round.runs || []).filter(r => r.subject === id);
  const settle = async (id, want) => { for (let i = 0; i < 40; i++) { if ((await roundRuns(id)).length >= want) return; await new Promise(r => setTimeout(r, 50)); } };

  test('Ask me first: their round is prepared (the driven half)', async () => {
    ai2.reset(); ai2.script(tool('round_answers', { answers: [] }));
    await W2.admin.json('/api/contracts/MK-FE23-A', { method: 'PUT', body: { contract: theirRound('MK-FE23-A'), baseVersion: 0 } });
    await settle('MK-FE23-A', 1);
    assert.equal((await roundRuns('MK-FE23-A')).length, 1, 'the event ran the agent');
    assert.equal(ai2.calls.length, 1, 'and it asked Jambo');
  });
  test('Leave it to me: no run, no AI call', async () => {
    await W2.admin.json('/api/agents/round/settings', { method: 'PUT', body: { level: 'mine' } });
    ai2.reset();
    await W2.admin.json('/api/contracts/MK-FE23-B', { method: 'PUT', body: { contract: theirRound('MK-FE23-B'), baseVersion: 0 } });
    await new Promise(r => setTimeout(r, 600));
    assert.equal((await roundRuns('MK-FE23-B')).length, 0, 'no run');
    assert.equal(ai2.calls.length, 0, 'no AI call');
  });
});
