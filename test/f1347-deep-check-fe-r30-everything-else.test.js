/* f1347 (fresh eyes) — DEEP CHECK ROUND 30, EVERYTHING ELSE, a separate reviewer (30 Nov 2026).
 *
 * Reviewed on origin/main e14ea0906 (after PR #1149) with the promises and not the round's findings. Each test below
 * is red on that commit:
 *   FE30-1 Jambo's day by the host's clock: the Board's analyst, the graph's filter, "which contract to start from",
 *          the draft from a sentence and the metadata reading were told today's date by UTC (and the chat's fallback by
 *          the host's own clock), while every count and check (aiToday, numbersOutside) keeps the workspace's day —
 *          between midnight in Nairobi and 03:00 he was told yesterday, and the date he repeated was flagged as a
 *          number he was never shown
 *   FE30-2 the Notebook's and My notes' refusals (who may add to the Company shelf, a note needs words, an event ends
 *          after it starts, …) reached a Swedish screen in English: none of them was in the page's table (srvMsg)
 * Source regions are found by their own words, never by line numbers; nothing here depends on the day it runs.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SRV = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');
const noComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* the source from `from` up to `to` (both found by their words), comments stripped */
function region(from, to){
  const a = SRV.indexOf(from); assert.ok(a >= 0, 'found: ' + from);
  const b = SRV.indexOf(to, a + from.length); assert.ok(b > a, 'found after it: ' + to);
  return noComments(SRV.slice(a, b));
}

describe('FE30-1 every prompt that tells Jambo the date tells him the workspace\'s day', () => {
  const UTC_DAY = /new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/;
  const places = [
    ['the Board\'s analyst', 'function boardAnalystClean', "You are HaTi's analyst on the Home BOARD"],
    ['the graph\'s filter', 'type: \'string\', enum: [\'risk\', \'obligations\'', 'You filter and cluster a contract portfolio'],
    ['which contract to start from', 'const scored = candidates', 'You advise which existing contract to use as the TEMPLATE'],
    ['the draft from a sentence', 'if (!cands.length) return res.status(400)', 'You help somebody start a contract'],
    ['the metadata reading', 'async function aiExtractCall(', 'Extract metadata from this contract. Today is'],
  ];
  for (const [name, from, to] of places){
    test(name + ': its "today" is aiToday(), never the UTC day', () => {
      const end = SRV.indexOf(to); assert.ok(end > 0, 'the prompt is there: ' + to);
      const r = region(from, to) + SRV.slice(end, SRV.indexOf('\n', end));
      assert.ok(!UTC_DAY.test(r), name + ' reads the day off the UTC clock');
      assert.match(r, /aiToday\(\)/, name + ' reads the workspace\'s day');
    });
  }
  test('the chat\'s fallback day (no day sent) is the workspace\'s, not the host\'s', () => {
    const src = region('function chatTodayLine(day) {', 'const AI_NOTEBOOK_RULE');
    const fn = src.slice(0, src.indexOf('\n}\n') + 3);
    /* 22:30 UTC on 30 Nov is already 1 Dec in Nairobi; the host runs on UTC */
    const AT = Date.UTC(2026, 10, 30, 22, 30);
    const RealDate = Date;
    class FakeDate extends RealDate { constructor(...a){ if (a.length) super(...a); else super(AT); } static now(){ return AT; } }
    const aiToday = () => new RealDate(AT).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
    const was = process.env.TZ; process.env.TZ = 'UTC';
    try {
      const line = new Function('Date', 'aiToday', 'CHAT_WEEKDAYS', fn + '\nreturn chatTodayLine;')(FakeDate, aiToday,
        ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])('');
      assert.match(line, /^TODAY: Tuesday 2026-12-01\./, 'told the workspace\'s day, got: ' + line.slice(0, 40));
    } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
  });
});

describe('FE30-2 the Notebook\'s and My notes\' refusals are said in Swedish', () => {
  const I = require('../js/i18n.js');
  const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
  const sentences = new Set();
  for (const [from, to] of [
    ['function myItemClean(kind, b, user, prev)', "app.delete('/api/me/items/:id'"],
    ["app.delete('/api/me/items/:id'", 'THE NOTEBOOK — DOCUMENTS JAMBO MAY QUOTE'],
    ['function nbClean(b, prev, user)', 'function nbCitedOf(cx, answer)'],
    ["app.post('/api/ai/plan'", 'const dayAdd = (d, n)'],
  ]) for (const m of region(from, to).matchAll(/error: '((?:[^'\\]|\\.)+)'/g)) sentences.add(m[1].replace(/\\'/g, "'"));
  /* the planner beside a person's own calendar: its refusal when it ran short */
  sentences.add('Jambo ran out of room before he could plan. Try again.');
  assert.ok(SRV.includes("'Jambo ran out of room before he could plan. Try again.'"), 'the planner still says it');
  test('the routes have their refusals', () => assert.ok(sentences.size >= 15, 'found ' + sentences.size));
  for (const en of sentences){
    test('"' + en + '" reads in Svenska', () => assert.notEqual(sv(() => I.srvMsg(en)), en));
  }
});
