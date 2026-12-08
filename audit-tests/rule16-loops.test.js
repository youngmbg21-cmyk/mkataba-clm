'use strict';
/* SECURITY ROUND 2 — RULE 16, THE LOOP CHECK (8 Dec 2026): "every loop has a clear end". HaTi is ONE Node process: one
   endless or very long run freezes every person on the platform. This file is the attack half of that check (the
   findings and the search commands are in the checklist doc, Audit results, Rule 16). Nothing is fixed here.
   House style: a test that documents a weakness asserts the weakness and says so in its name ("GAP:"); when the fix
   lands it is FLIPPED to "FIXED (was GAP …)", never deleted. A test that proves something already holds says "HOLDS". */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');
const { makeZip } = require('../server/heavy.js');

const ROOT = path.join(__dirname, '..');
const SERVER = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');
const bodyOfFn = (src, head) => { const at = src.indexOf(head); assert.ok(at > -1, 'no ' + head); let d = 0, started = false;
  for (let i = src.indexOf('{', at); i < src.length; i++) { if (src[i] === '{') { d++; started = true; } else if (src[i] === '}') { d--; if (started && !d) return src.slice(at, i + 1); } } throw new Error('unbalanced ' + head); };
const DOCX = 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,';
const docx = xml => makeZip([{ name: '[Content_Types].xml', data: Buffer.from('<Types/>') }, { name: 'word/document.xml', data: Buffer.from(xml) }]);

/* the slowest answer to /api/status while `work()` runs: how long the whole server could not answer anyone else */
async function stallWhile(h, work) {
  let done = false, max = 0;
  const ping = (async () => { while (!done) { const a = Date.now(); try { await fetch(h.base + '/api/status'); } catch (_) {} max = Math.max(max, Date.now() - a); await new Promise(r => setTimeout(r, 10)); } })();
  const t0 = Date.now(); const out = await work(); const took = Date.now() - t0; done = true; await ping;
  return { out, took, stall: max };
}

describe('Rule 16 — loops over data the server is given', () => {
  let h, W, ai;
  before(async () => { ai = await H.startScriptedAi(); h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); await ai.stop(); });
  const alive = async () => (await fetch(h.base + '/api/status')).status === 200;

  /* ---- 1  circular references ---- */
  test('HOLDS: a contract cannot be filed under itself, nor under its own child (no circle of parents can be made)', async () => {
    const mk = (id, parentId) => Object.assign(H.fixtureContract(id, 'Loop ' + id, 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.'), parentId ? { parentId, relation: 'amendment' } : {});
    assert.equal((await W.admin.raw('/api/contracts/MK-L1', { method: 'PUT', body: { contract: mk('MK-L1'), baseVersion: 0 } })).status, 200);
    assert.equal((await W.admin.raw('/api/contracts/MK-L2', { method: 'PUT', body: { contract: mk('MK-L2', 'MK-L1'), baseVersion: 0 } })).status, 200);
    const got = await W.admin.json('/api/contracts/MK-L1');
    const circle = await W.admin.raw('/api/contracts/MK-L1', { method: 'PUT', body: { contract: Object.assign({}, got.contract || got, { parentId: 'MK-L2', relation: 'amendment' }), baseVersion: got.version != null ? got.version : 1 } });
    assert.equal(circle.status, 400, 'its own child as parent: ' + circle.text.slice(0, 100));
    const self = await W.admin.raw('/api/contracts/MK-L3', { method: 'PUT', body: { contract: mk('MK-L3', 'MK-L3'), baseVersion: 0 } });
    assert.equal(self.status, 400, 'itself as parent: ' + self.text.slice(0, 100));
    const t0 = Date.now();
    for (const p of ['/api/bootstrap', '/api/contracts?limit=50&offset=0', '/api/contracts/MK-L1', '/api/status']) assert.ok((await W.admin.raw(p)).status < 500, p);
    assert.ok(Date.now() - t0 < 5000 && await alive());
  });

  /* ---- 2  a body nested far deeper than any real record ---- */
  test('HOLDS: a record field nested 20,000 levels deep is refused at once (400), anywhere a record carries free-form data', async () => {
    const deep = '{"a":'.repeat(20000) + '1' + '}'.repeat(20000);
    for (const k of ['metadata', 'comments', 'changes', 'negotiation', 'audit', 'fields']) {
      const body = '{"contract":{"id":"MK-D-' + k + '","name":"Deep","counterparty":"X","folder":"proc","status":"Draft","' + k + '":' + deep + '},"baseVersion":0}';
      const t0 = Date.now();
      const r = await fetch(h.base + '/api/contracts/MK-D-' + k, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: W.admin.cookie }, body });
      const text = await r.text();
      assert.equal(r.status, 400, k + ': ' + r.status + ' ' + text.slice(0, 80));
      assert.ok(Date.now() - t0 < 2000, k + ' answered in ' + (Date.now() - t0) + ' ms');
    }
    assert.ok(await alive() && (await W.admin.raw('/api/bootstrap')).status === 200);
  });

  /* ---- 3  an outside service that always says "there is more" ---- */
  test('HOLDS: a model that asks for another tool turn forever is stopped after AI_CHAT_STEPS', async () => {
    ai.reset();
    let n = 0; for (let i = 0; i < 40; i++) ai.script(() => ({ content: [{ type: 'tool_use', id: 'tu_loop_' + (n++), name: 'search_hati', input: { query: 'supply' } }], stopReason: 'tool_use' }));
    const r = await W.admin.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'find supply' }], context: {} } });
    const m = /const AI_CHAT_STEPS = (\d+);/.exec(SERVER); const steps = Number(m && m[1]);
    assert.ok(steps > 0 && steps <= 12, 'the ceiling exists and is small: ' + steps);
    assert.ok(ai.calls.length >= 3, 'the loop really ran: ' + ai.calls.length + ' calls, answer ' + r.status + ' ' + r.text.slice(0, 80));
    assert.ok(ai.calls.length <= steps + 2, `the provider was asked ${ai.calls.length} times (ceiling ${steps}); the answer was ${r.status}`);
    assert.ok(r.status < 500 || /ERR-/.test(r.text));
  });
  test('HOLDS: a web lookup the provider keeps pausing is continued three times at most', async () => {
    const c = H.fixtureContract('MK-LK', 'Lookup', 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.');
    assert.equal((await W.admin.raw('/api/contracts/MK-LK', { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
    ai.reset();
    for (let i = 0; i < 30; i++) ai.script(() => ({ content: [{ type: 'text', text: 'FACT: more to come' }], stopReason: 'pause_turn' }));
    const r = await W.admin.raw('/api/party-records/lookup', { method: 'POST', body: { name: 'Nordkust Industri AB', again: true } });
    assert.ok(r.status < 500 || /ERR-/.test(r.text), 'answered: ' + r.status);
    assert.ok(ai.calls.length >= 2, 'the loop really ran: ' + ai.calls.length + ' calls, answer ' + r.status + ' ' + r.text.slice(0, 80));
    assert.ok(ai.calls.length <= 3, 'the provider was asked ' + ai.calls.length + ' times (a ceiling of 3)');
  });

  /* ---- 4  the Word file: a tiny file that holds every person's request ---- */
  test('GAP: a 0.6 KB Word file of unclosed tags holds the whole server for seconds, and doubling it takes four times as long', async () => {
    const run = async n => stallWhile(h, () => W.admin.raw('/api/templates/upload', { method: 'POST', body: { dataUrl: DOCX + docx('<w:p>'.repeat(n)).toString('base64'), fileName: 'x.docx' } }));
    const a = await run(20000), b = await run(40000);
    assert.equal(a.out.status, 400, 'refused in the end ("no readable text"), but only after the work');
    assert.ok(b.stall >= 800, `40,000 opening tags stopped the server answering anyone for ${b.stall} ms (the time to refuse: ${b.took} ms)`);
    assert.ok(b.took >= 2.5 * Math.max(a.took, 50), `the time grows with the square: ${a.took} ms at 20,000, ${b.took} ms at 40,000`);
    assert.ok(await alive());
  });
  test('GAP: a Word file is unpacked in full, in the one line, before the file gate sees it (no cap on what a zip may unpack to)', () => {
    const route = bodyOfFn(SERVER, "app.post('/api/templates/upload'");
    assert.ok(route.indexOf('tplDocxStructure(bytes)') > -1 && route.indexOf('tplDocxStructure(bytes)') < route.indexOf('fileGate('), 'the unpack runs before the gate');
    const zipEntry = bodyOfFn(SERVER, 'function tplZipEntry(');
    assert.ok(/inflateRawSync\(raw\)/.test(zipEntry) && !/maxOutputLength/.test(zipEntry), 'tplZipEntry unpacks with no limit');
    const bare = []; SERVER.split('\n').forEach((l, i) => { if (/inflate(Raw)?Sync\(/.test(l) && !/maxOutputLength/.test(l)) bare.push(i + 1); });
    assert.deepEqual(bare, bare.slice().sort((x, y) => x - y)); assert.ok(bare.length >= 3, 'unpack calls with no output limit: lines ' + bare.join(', '));
  });

  /* ---- 5  a mail service that never answers ---- */
  test('GAP: the mail call to the provider has no time limit of its own', () => {
    const head = SERVER.indexOf('async function sendEmail(');
    const at = SERVER.indexOf("fetch((process.env.RESEND_BASE_URL", head); assert.ok(head > -1 && at > head && at - head < 4000, 'found the mail call');
    const call = SERVER.slice(at, SERVER.indexOf('});', at) + 3);
    assert.ok(!/signal/.test(call), 'no AbortSignal on the mail fetch');
  });

  /* ---- 6  a contract body of repeated "<" (the search-index text strip, richBodyToSearchText) ---- */
  test('GAP: a saved contract whose wording is repeated "<" holds the whole server, and the time grows with the square', async () => {
    const save = (id, n) => { const c = H.fixtureContract(id, 'Angle ' + n, 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.'); c.format = 'rich'; c.redlineText = '<'.repeat(n);
      return W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: 0 } }); };
    const a = await stallWhile(h, () => save('MK-RX-1', 30000));
    const b = await stallWhile(h, () => save('MK-RX-2', 60000));
    assert.ok([200, 400, 413].includes(a.out.status) && await alive(), 'server still up: ' + a.out.status);
    assert.ok(b.stall >= 800, 'the server could not answer anyone for ' + b.stall + ' ms (60,000 characters)');
    assert.ok(b.took >= 2.5 * a.took, 'doubling the text more than doubled the time: ' + a.took + ' ms -> ' + b.took + ' ms');
  });
});
