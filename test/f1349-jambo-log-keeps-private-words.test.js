/* f1349 — THE ADMIN'S JAMBO LOG KEEPS A PERSON'S PRIVATE WORDS (owner's decisions, 30 Nov 2026, item 8).
   Run: node --test --test-reporter=spec test/f1349-jambo-log-keeps-private-words.test.js

   THE RULING: a Jambo turn that read someone's private note (My notes, my_items) or a document on their own "Mine"
   Notebook shelf shows admins THAT the turn happened — who, when, the tools — but not its words (question and answer),
   except to the person who asked. Server-side, on GET /api/ai/log (the admin-only log; Deep Check FE30 left it to the
   owner). Judged by what Jambo was HANDED that turn (the one search's hits), so a paraphrase is kept too.

   WHO MUST NOT read the words: another admin (red before: the log returned them); a non-admin or a Viewer (no log at
   all: 403, control); anyone going straight to the server (this IS the server's answer). The asker, if an admin,
   still reads their own words; a turn that read nothing private is unchanged. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

let ai, h, W, viewer;
const NOTE = 'Board wants out of the Naivas deal by March — keep quiet until the offsite.';
const RESEARCH = 'My working theory: the exclusivity clause is unenforceable after year two.';
const ask = (cl, q, words, kinds, answer) => {
  ai.reset();
  ai.script([{ type: 'tool_use', id: 'tu_s', name: 'search_hati', input: { words, kinds } }]);
  ai.script([{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: { answer, citations: [] } }]);
  return cl.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: q }] } });
};

before(async () => {
  ai = await startScriptedAi();
  h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/users', { method: 'POST', body: { name: 'Read Only', email: 'viewer-f1349@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  viewer = h.client('viewer-f1349');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer-f1349@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  /* a second admin: the colleague whose words the first admin must not read */
  const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { role: 'admin' } });
  assert.equal(r.status, 200, r.text);
  const n = await W.unrestricted.raw('/api/me/items', { method: 'POST', body: { kind: 'note', item: { body: NOTE } } });
  assert.equal(n.status, 200, n.text);
  const d = await W.unrestricted.raw('/api/notebook', { method: 'POST', body: { shelf: 'mine', name: 'Exclusivity research', kind: 'research', text: RESEARCH } });
  assert.equal(d.status, 200, d.text);
});
after(async () => { await h.stop(); await ai.stop(); });

test('a turn that read the asker\'s private note: another admin sees it happened, not its words (red before the fix)', async () => {
  const q = 'f1349: what did I note about Naivas?';
  const r = await ask(W.unrestricted, q, 'Naivas offsite', ['note'], 'Your note says the board wants out by March.');
  assert.equal(r.status, 200, r.text);
  assert.match(JSON.stringify(ai.calls), /Board wants out of the Naivas deal/, 'control: Jambo was handed the private note');
  const log = await W.admin.json('/api/ai/log?limit=500');
  const text = JSON.stringify(log);
  assert.doesNotMatch(text, /f1349: what did I note about Naivas|board wants out by March/, 'another admin reads the colleague\'s private words');
  const e = log.entries.find(x => x.privateRead && x.userEmail === 'everything@example.co.ke');
  assert.ok(e, 'the turn is still in the log: that it happened is the audit');
  assert.equal(e.question, null); assert.equal(e.answer, null);
  assert.deepEqual(e.toolsUsed, ['search_hati']); assert.ok(e.at);
  assert.ok(log.withheld >= 1, 'how many are withheld is said');
});

test('a turn that read a document on the asker\'s Mine shelf is kept the same way (red before the fix)', async () => {
  const q = 'f1349: what is my exclusivity theory?';
  const r = await ask(W.unrestricted, q, 'exclusivity unenforceable', ['notebook'], 'Your research says it is unenforceable after year two.');
  assert.equal(r.status, 200, r.text);
  const text = JSON.stringify(await W.admin.json('/api/ai/log?limit=500'));
  assert.doesNotMatch(text, /my exclusivity theory|unenforceable after year two/);
});

test('the person who asked still reads their own turn, words and all', async () => {
  const log = await W.unrestricted.json('/api/ai/log?limit=500');
  const e = log.entries.find(x => x.question === 'f1349: what did I note about Naivas?');
  assert.ok(e, 'the asker reads their own question'); assert.equal(e.privateRead, true);
  assert.match(e.answer, /board wants out by March/);
});

test('control: a turn that read nothing private keeps its words for every admin', async () => {
  const q = 'f1349: which supplier is in Nandi?';
  const r = await ask(W.unrestricted, q, 'Nandi Dairy', ['contract'], 'Nandi Dairy, on the Raw Milk Collection.');
  assert.equal(r.status, 200, r.text);
  const e = (await W.admin.json('/api/ai/log?limit=500')).entries.find(x => x.question === q);
  assert.ok(e); assert.equal(e.answer, 'Nandi Dairy, on the Raw Milk Collection.'); assert.equal(e.privateRead, undefined);
});

test('a follow-up that carries the private answer in its history is kept too, though it searched nothing (second reviewer)', async () => {
  /* the first answer came back marked, so the page can say so on the next ask */
  const first = await ask(W.unrestricted, 'f1349: remind me of my Naivas note', 'Naivas offsite', ['note'], 'Your note says the board wants out by March.');
  assert.equal(first.status, 200, first.text);
  assert.equal(JSON.parse(first.text).privateRead, true, 'the answer says it read private words');
  const follow = async (privateCarried, q) => {
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: { answer: 'Shorter: board out by March, keep quiet.', citations: [] } }]);
    return W.unrestricted.raw('/api/ai/chat', { method: 'POST', body: { context: privateCarried ? { privateCarried: true } : {}, messages: [
      { role: 'user', content: 'f1349: remind me of my Naivas note' }, { role: 'assistant', content: 'Your note says the board wants out by March.' },
      { role: 'user', content: q }] } });
  };
  const r = await follow(true, 'f1349: make it shorter');
  assert.equal(r.status, 200, r.text);
  const text = JSON.stringify(await W.admin.json('/api/ai/log?limit=500'));
  assert.doesNotMatch(text, /make it shorter|board out by March, keep quiet/, 'the follow-up repeats the note: another admin must not read it');
  /* control: the same follow-up without the mark is an ordinary turn (the mark is what carries it) */
  const r2 = await follow(false, 'f1349: make it shorter, unmarked');
  assert.equal(r2.status, 200, r2.text);
  assert.ok((await W.admin.json('/api/ai/log?limit=500')).entries.find(x => x.question === 'f1349: make it shorter, unmarked'));
});

test('the page marks a conversation whose history carries a private answer (copilotAskSend)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'ai.js'), 'utf8');
  const a = src.indexOf('const _aiPrivatePrints'), b = src.indexOf('async function copilotAskSend1');
  assert.ok(a > 0 && b > a, 'the page keeps a print of a private answer');
  const env = new Function(src.slice(a, b).replace(/async function copilotAskSend\([\s\S]*$/, '') + '; return { aiPrivateNote, aiPrivateCarried };')();
  assert.equal(env.aiPrivateCarried([{ role: 'assistant', content: 'Your note says the board wants out by March.' }]), false, 'nothing marked yet');
  env.aiPrivateNote({ privateRead: true, answer: 'Your **note** says the board wants out by March.' });
  assert.equal(env.aiPrivateCarried([{ role: 'user', content: 'hi' }, { role: 'assistant', content: '<p>Your <b>note</b> says the board wants out by March.</p>' }, { role: 'user', content: 'shorter' }]), true);
  assert.equal(env.aiPrivateCarried([{ role: 'assistant', content: 'Nandi Dairy, on the Raw Milk Collection.' }]), false, 'another answer is not marked');
  assert.match(src.slice(b - 400, b), /privateCarried:true/, 'copilotAskSend sends the mark');
});

test('control: a non-admin and a Viewer read no log at all', async () => {
  assert.equal((await W.restricted.raw('/api/ai/log')).status, 403);
  assert.equal((await viewer.raw('/api/ai/log')).status, 403);
});
