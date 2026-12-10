/* f1431 · STOP KEEPS WHAT IS ALREADY WITH JAMBO, AND STILL COUNTS IT (E17 J5 follow-up, 10 Dec 2026).
   The cap on answers running at once (E17 J5) stopped a model call when its page closed, so a slot given back was a call
   that had ended. But a column read is built the other way (the owner, 28 Oct 2026, "Stop means stop"): Stop starts no
   further read, and the few already with Jambo FINISH and are kept per wording — paid once, free on "Read the N left".
   Cancelling them threw that work away, and GitHub's browser checks went red (stop-and-reads, discover-page, handbook).
   Now the column read takes the slot's HOLD: a closed page neither stops its calls nor frees its slot; the slot comes
   back when the read really ends, so six at once still means six.
   Fails at the parent of this fix: the stopped read is lost (asked again it calls Jambo again), and its slot was given
   back at once (all six of the next asks were let in). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A } = require('./helpers');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
const wait = ms => new Promise(r => setTimeout(r, ms));

test('f1431 a stopped column read finishes what is with Jambo, keeps it, and holds its slot until it ends', async () => {
  const MAX = Number((/const AI_RUNNING_MAX = (\d+);/.exec(SRC) || [])[1]);
  assert.ok(MAX >= 2, 'the cap is read from the server');
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { contracts: [fixtureContract('KP-01', 'Supply Agreement', 'Kalimo Sugar', FOLDER_A, 1000000, 'Signed',
      'SUPPLY AGREEMENT\n\n9. Law\nThis agreement is governed by the laws of Kenya.')] });
    const Q = "Which country's law governs this contract?";
    h.ai.slow(1500);
    h.ai.reset();
    /* 1. the read starts as a stream; the reader presses Stop (the page lets go) while Jambo is still reading */
    const ctl = new AbortController();
    const read = fetch(h.base + '/api/ai/column', { method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Cookie: W.admin.cookie, Origin: h.base },
      body: JSON.stringify({ question: Q, name: 'Law', ids: ['KP-01'], stream: true }) }).then(r => r.text()).catch(() => null);
    await wait(400);
    assert.equal(h.ai.calls.length, 1, 'the contract went to Jambo');
    ctl.abort(); await read;
    await wait(100);
    /* 2. while that read is still with Jambo it still counts: only MAX - 1 more answers are let in */
    const more = await Promise.all(Array.from({ length: MAX }, () => W.admin.raw('/api/ai/settings-why', { method: 'POST', body: { q: 'why' } })));
    const busy = more.filter(r => r.status === 429);
    assert.equal(busy.length, 1, `the stopped read still holds its slot: ${MAX - 1} more let in, one refused`);
    assert.equal(busy[0].json.kind, 'busy');
    /* 3. once it has finished, its answer is kept: asked again, nothing goes to Jambo */
    await wait(1600);
    h.ai.slow(0);
    const again = await W.admin.json('/api/ai/column', { method: 'POST', body: { question: Q, name: 'Law', ids: ['KP-01'] } });
    assert.equal(again.calls, 0, 'the read under way when Stop was pressed was finished and kept — not paid for twice');
    assert.equal(again.cached, 1);
    /* 4. and its slot came back: a full MAX are let in again */
    const after = await Promise.all(Array.from({ length: MAX }, () => W.admin.raw('/api/ai/settings-why', { method: 'POST', body: { q: 'why' } })));
    assert.equal(after.filter(r => r.status === 429).length, 0, 'every slot is free once the read has ended');
  } finally { await h.stop(); }
});

test('f1431 the hold is the column read\'s alone: every other route still stops its call when the page closes', () => {
  const body = SRC.slice(SRC.indexOf('function aiSlotTake('), SRC.indexOf('function aiCeilingNow('));
  assert.match(body, /if \(req\._aiHeld\) \{ req\._aiHeld\.then\(giveBack\)\.catch\(e => hatiQuiet\('server:aiSlotTake \(held\)', e\)\); return; \}/, 'a held route gives its slot back when its work ends');
  assert.match(body, /try \{ ac\.abort\(\); \}/, 'any other route stops its model call on close');
  const holders = SRC.match(/req\._aiHold\(\)/g) || [];
  assert.equal(holders.length, 1, 'one route takes the hold');
  assert.match(SRC, /const aiHeldRoute = fn => async \(req, res\) => \{\n  const letGo = typeof req\._aiHold === 'function' \? req\._aiHold\(\) : \(\) => \{\};\n  try \{ await fn\(req, res\); \} finally \{ letGo\(\); \}/, 'the wrapper always lets go');
  assert.equal((SRC.match(/aiHeldRoute\(async/g) || []).length, 1, 'one route wears it');
  assert.match(SRC, /app\.post\('\/api\/ai\/column', auth, editor, rlAiDeep, aiFeature\('column'\), aiBudgetGuard, aiHeldRoute\(async \(req, res\) => \{/, 'the column read takes it');
});
