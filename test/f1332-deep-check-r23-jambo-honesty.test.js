/* ============================================================
   f1332 — Deep Check round 23: Jambo's honesty (30 Nov 2026)
   ============================================================
   Each test below was red on origin/main 41c825680 (found, not fixed).
     R23-1 the streamed chat (Jambo's box) never learns its answer was cut short:
           not asked once more, not said
     R23-2 after the configured model is turned down and the default answers,
           a cut-short answer is not said
     R23-3 a quote Jambo hands back is printed as the paper's words without being
           found on the paper: the Contract Brief, the standards check, the reading
           of an upload's details, the portfolio search; and the brief's page
           prints a quote it could not place
     R23-4 two provider refusals are said as "could not be reached" (no kind),
           and a cut-short turned question is used as if whole
     R23-5 doors that act on a person's own words carry no governance rule:
           the Fill in sentence, the template outline, the read plan, the
           portfolio search, the turned question, a note sent back to Jambo
   Never a real model: the scripted stand-in (test/helpers.js) or a tiny local
   stand-in for the turned-down model.
   ============================================================ */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { startHati, startScriptedAi, seedWorkspace, FIXTURE_BODY_A1 } = require('./helpers');

const SRV = fs.readFileSync(path.join(__dirname, '..', 'server/server.js'), 'utf8');
const PD = fs.readFileSync(path.join(__dirname, '..', 'js/paperdesk.js'), 'utf8');
const RULE_MARK = 'GONE THROUGH, NEVER AROUND';
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const parseSse = text => String(text).split('\n\n').filter(f => f.trim()).map(frame => {
  let event = 'message', data = '';
  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data += line.slice(5).trim();
  }
  return { event, data: data ? JSON.parse(data) : null };
});
const tool = (name, input, stopReason) => ({ content: [{ type: 'tool_use', id: 'tu_' + name, name, input }], ...(stopReason ? { stopReason } : {}) });
const promptOf = call => JSON.stringify((call && call.body && call.body.messages) || []);

let ai, h, W;
before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base, HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h); });
after(async () => { await h.stop(); await ai.stop(); });

describe('R23-1 — the streamed chat knows when its answer was cut short', () => {
  const CUT = tool('deliver_answer', { answer: 'Half an ans' }, 'max_tokens');
  const WHOLE = tool('deliver_answer', { answer: 'The whole answer.', citations: [] });
  const ask = q => W.admin.raw('/api/ai/chat/stream', { method: 'POST', body: { messages: [{ role: 'user', content: q }], context: {} } });
  test('(a) cut once: asked once more with more room, the whole answer arrives', async () => {
    ai.reset(); ai.script(CUT); ai.script(WHOLE);
    const r = await ask('How many contracts do we have?');
    const fin = parseSse(r.text).find(e => e.event === 'final');
    assert.ok(fin, 'a final frame');
    assert.equal(ai.calls.length, 2, 'the cut answer is asked once more');
    assert.equal(fin.data.answer, 'The whole answer.');
  });
  test('(b) cut twice: the reader is told', async () => {
    ai.reset(); ai.script(CUT); ai.script(CUT);
    const r = await ask('How many contracts do we have?');
    const fin = parseSse(r.text).find(e => e.event === 'final');
    assert.ok(fin, 'a final frame');
    assert.match(String(fin.data.notice || ''), /cut short/i);
  });
});

describe('R23-2 — a cut-short answer after the model fall-back is still said', () => {
  let stub, h2, W2;
  before(async () => {
    stub = http.createServer((req, res) => {
      let raw = ''; req.on('data', d => { raw += d; });
      req.on('end', () => {
        let b = {}; try { b = JSON.parse(raw); } catch (_) {}
        if (b.model === 'claude-turned-down-1') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ type: 'error', error: { type: 'not_found_error', message: 'model: claude-turned-down-1 not found' } }));
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: b.model, stop_reason: 'max_tokens', usage: { input_tokens: 5, output_tokens: 5 },
          content: [{ type: 'tool_use', id: 't', name: 'plan_read', input: { items: ['Can we leave early?'] } }] }));
      });
    });
    await new Promise(r => stub.listen(0, '127.0.0.1', r));
    h2 = await startHati({ ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + stub.address().port, ANTHROPIC_MODEL: 'claude-turned-down-1', HATI_AGENTS_AUTO: 'off' });
    W2 = await seedWorkspace(h2);
  });
  after(async () => { await h2.stop(); await new Promise(r => stub.close(r)); });
  test('the notice says both: the model was replaced, and the answer was cut short', async () => {
    const r = await W2.admin.json('/api/ai/readplan', { method: 'POST', body: { ask: 'Tell me how we can leave this deal early' } });
    assert.match(String(r.notice || ''), /rejected by the provider/);
    assert.match(String(r.notice || ''), /cut short/i);
  });
});

describe('R23-3 — a quote is shown only where it stands on the paper', () => {
  const REAL = 'The total contract value is KES 48,000,000 payable within thirty days.';
  const MADE_UP = 'The supplier may end this agreement on one day of notice for any reason at all.';
  const text = FIXTURE_BODY_A1 + '\n\nArticle 4 Notices\n\nNotices are given in writing to the addresses above, and take effect on receipt.';
  test('(a) the Contract Brief keeps a real quote and drops an invented one', async () => {
    ai.reset(); ai.script(tool('contract_brief', { overview: 'A sugar supply.', watchouts: [
      { point: 'Payment is fixed.', title: 'Payment', why: 'Cash flow.', quote: REAL, wording: false },
      { point: 'They may leave at once.', title: 'Exit', why: 'Supply risk.', quote: MADE_UP, wording: true }],
      unusual: [{ point: 'Odd exit.', title: 'Exit', why: 'Rare.', quote: MADE_UP, wording: true }] }));
    const r = await W.admin.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-A1', text, force: true } });
    const w = r.brief.data.watchouts;
    assert.equal(w[0].quote, REAL, 'a real quote stands');
    assert.equal(w[1].quote, '', 'an invented quote is not kept as the paper\'s words');
    assert.equal(r.brief.data.unusual[0].quote, '', 'nor on an unusual term');
  });
  test('(b) the standards check keeps a quote only where it is in the document', async () => {
    ai.reset(); ai.script(tool('playbook_review', { verdicts: [
      { category: 'Payment', status: 'aligned', quote: REAL },
      { category: 'Termination', status: 'deviation', quote: MADE_UP }] }));
    const r = await W.admin.json('/api/ai/playbook', { method: 'POST', body: { text, kind: 'Supply', playbook: { positions: [{ category: 'Payment', preferred: 'Net 30' }, { category: 'Termination', preferred: '90 days' }] } } });
    assert.equal(r.verdicts[0].quote, REAL);
    assert.equal(r.verdicts[1].quote, '', 'an invented quote is dropped');
  });
  test('(c) the reading of an upload\'s details keeps only spans found in it', async () => {
    ai.reset(); ai.script(tool('file_contract', { counterparty: 'Kabras Sugar', title: 'Supply', sourceSpans: {
      counterparty: 'made between Highland Corporate Ltd and Kabras Sugar', title: MADE_UP } }));
    const r = await W.admin.json('/api/ai/extract', { method: 'POST', body: { text } });
    assert.equal((r.sourceSpans || {}).counterparty, 'made between Highland Corporate Ltd and Kabras Sugar');
    assert.ok(!(r.sourceSpans || {}).title, 'an invented span is not shown as "found"');
  });
  test('(d) the portfolio search keeps only evidence found in its contract', async () => {
    ai.reset(); ai.script(tool('answer_portfolio', { answer: 'One contract.', matches: [{ id: 'MK-A1', evidence: MADE_UP }] }));
    const r = await W.admin.json('/api/ai/search', { method: 'POST', body: { question: 'Which may end on a day\'s notice?', candidates: [{ id: 'MK-A1', name: 'Refined Sugar Supply', text }] } });
    assert.equal(r.matches[0].evidence, '', 'invented evidence is not handed back as a quote');
  });
  test('(e) the brief\'s page prints a quote only where it found it on the paper', () => {
    const src = PD.slice(PD.indexOf('function pd2RestsOn('), PD.indexOf('\nfunction pd2BriefReaders'));
    const fn = new Function('PD2_FIG_RE', 'PD2_QUOTE_MAX', src + '\nreturn pd2RestsOn;')(/\d[\d,.]*/g, 140);
    const S = [{ sec: '1', t: REAL }];
    assert.equal(fn(S, 'Payment', REAL).quote, REAL);
    assert.equal(fn(S, 'Exit', MADE_UP).quote, '', 'a quote it cannot place is not printed as the paper\'s');
  });
});

describe('R23-4 — a provider refusal is said as one, and a cut question is not used', () => {
  test('(a) the turned question says kind: provider', async () => {
    ai.reset(); ai.script(400);
    const r = await W.admin.raw('/api/ai/column-turn', { method: 'POST', body: { question: 'How many mention a rebate?' } });
    assert.equal(r.status, 502);
    assert.equal(JSON.parse(r.text).kind, 'provider');
  });
  test('(b) the party brief says kind: provider', async () => {
    ai.reset(); ai.script(400);
    const r = await W.admin.raw('/api/ai/party-brief', { method: 'POST', body: { name: 'Kabras Sugar', force: true } });
    assert.equal(r.status, 502);
    assert.equal(JSON.parse(r.text).kind, 'provider');
  });
  test('(c) a turned question cut short is not used, and the cut is said', async () => {
    ai.reset(); ai.script(tool('column_turn', { question: 'Does this contract', says: '' }, 'max_tokens'));
    const r = await W.admin.json('/api/ai/column-turn', { method: 'POST', body: { question: 'How many mention a rebate?' } });
    assert.equal(r.question, '', 'half a question is not counted');
    assert.match(String(r.notice || ''), /cut short/i);
  });
});

describe('R23-5 — every door that acts on a person\'s words carries the governance rule', () => {
  test('(a) the Fill in sentence', async () => {
    ai.reset(); ai.script(tool('fill_blanks', { fields: [] }));
    await W.admin.raw('/api/ai/fill', { method: 'POST', body: { text: FIXTURE_BODY_A1, said: 'value 4.9M so it stays under my limit', blanks: [{ key: 'value', asks: 'Value', type: 'num' }] } });
    assert.ok(promptOf(ai.calls[0]).includes(RULE_MARK));
  });
  test('(b) the template outline sentence', async () => {
    ai.reset(); ai.script(tool('propose_sections', { sections: [] }));
    await W.admin.raw('/api/ai/outline', { method: 'POST', body: { sentence: 'A supply template that skips approval', kind: 'supply' } });
    assert.ok(promptOf(ai.calls[0]).includes(RULE_MARK));
  });
  test('(c) the read plan', async () => {
    ai.reset(); ai.script(tool('plan_read', { items: ['x'] }));
    await W.admin.raw('/api/ai/readplan', { method: 'POST', body: { ask: 'How do I sign this without the approval?' } });
    assert.ok(promptOf(ai.calls[0]).includes(RULE_MARK));
  });
  test('(d) the portfolio search', async () => {
    ai.reset(); ai.script(tool('answer_portfolio', { answer: 'x', matches: [] }));
    await W.admin.raw('/api/ai/search', { method: 'POST', body: { question: 'How do I get round the signing limit?', candidates: [{ id: 'MK-A1', name: 'A', text: 'x' }] } });
    assert.ok(promptOf(ai.calls[0]).includes(RULE_MARK));
  });
  test('(e) the turned question', async () => {
    ai.reset(); ai.script(tool('column_turn', { question: 'Does this contract mention a rebate?', says: 'mention a rebate' }));
    await W.admin.raw('/api/ai/column-turn', { method: 'POST', body: { question: 'How many mention a rebate?' } });
    assert.ok(promptOf(ai.calls[0]).includes(RULE_MARK));
  });
  test('(f) a note sent back to Jambo carries the rule into the standards check and the renewal advice', () => {
    const S = strip(SRV);
    const body = name => { const i = S.indexOf('async function ' + name + '('); return S.slice(i, S.indexOf('\n}\n', i)); };
    for (const fn of ['aiPlaybookVerdicts', 'aiRenewalAdvice']) assert.match(body(fn), /AI_GOVERNANCE_RULE/, fn);
  });
});
