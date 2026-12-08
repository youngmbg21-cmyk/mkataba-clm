/* SECURITY ROUND 2 — RULE 4 (7 Dec 2026): ZERO IS NOT MISSING.
   The rule: zero, an intentional blank (null / empty text) and a value never provided (undefined) are handled
   separately; numbers are never checked with `if (!value)`, and defaults use `??`.
   Proof: tests feed 0, empty text and a missing field into every key number and check the result.

   Each key number below is fed 0, '' (or null) and a missing field, against a REAL server where a route carries it,
   and through the shared function where the browser reads the same number:
   - the signing cap (PATCH /api/users/:id → signCapOfRow / signCapOf)
   - an approval rule's value threshold (srvRuleMatches / ruleMatches, seen on the server through `_ruleState.rules`)
   - the review gate's value threshold (rvGateCfg + srvReviewValueMet / reviewGateCfg + reviewValueMet)
   - a watch's day window (POST /api/me/watches, renewal and obligation)
   - the review reminder's "days with you" (POST /api/contracts/:id/review-request, the mail it sends)
   - the notice period the renewal adviser is handed (POST /api/ai/renewal, advice.signals.noticePeriodDays)
   - whether the deal's value is still owed (srvValueOwed): 0 is the record's "no figure yet"; "no money passes"
     (valueType none) is the way a deal says it carries none. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const H = require('../test/helpers');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));

const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fnText = (file, name, kw = 'function ') => {
  const s = src(file); const i = s.indexOf(kw + name + '('); assert.ok(i >= 0, name + ' found in ' + file);
  let d = 0; const j = s.indexOf('{', i);
  for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); }
  throw new Error('unclosed ' + name);
};
const isoDay = off => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const BIG = { id: 'MK-B2', value: 78000000, valueType: 'standard', metadata: { currency: JX.fxHomeCode() } };
const rule = (id, op, value) => { const cond = { type: 'value', op }; if (value !== undefined) cond.value = value;
  return { id, order: 1, cond, approver: { kind: 'role', role: 'admin' } }; };

/* ---------- the shared functions, both hosts ---------- */
function serverCtx() {
  const c = vm.createContext({ ...JX });
  const names = ['srvApprovalValueView', 'srvRuleMatches', 'srvReviewValueMet', 'signCapOfRow', 'srvValueOwed', 'srvDaysParam'];
  vm.runInContext(names.filter(n => src('server/server.js').includes('function ' + n + '(')).map(n => fnText('server/server.js', n)).join('\n'), c);
  return c;
}
function browserCtx() {
  const c = vm.createContext({ ...JX, window: {} });
  const ap = ['ruleThresholdOf', 'approvalValueView', '_apHiddenValueRule', 'ruleMatches', 'signCapOf'].filter(n => src('js/approvals.js').includes('function ' + n + '('));
  const rv = ['reviewThresholdOf', 'reviewValueMet'].filter(n => src('js/review.js').includes('function ' + n + '('));
  vm.runInContext(ap.map(n => fnText('js/approvals.js', n)).join('\n') + '\n' + rv.map(n => fnText('js/review.js', n)).join('\n'), c);
  return c;
}

describe('Rule 4 — the shared readings: 0, blank and missing are three different answers, the same on both hosts', () => {
  const S = serverCtx(), B = browserCtx();
  const srv = n => vm.runInContext(n, S), web = n => vm.runInContext(n, B);

  test('4.1 a signing cap of 0 is a limit of 0; blank and missing are "not decided" — both hosts', () => {
    const s = srv('signCapOfRow'), b = web('signCapOf');
    assert.deepEqual({ ...s({ sign_cap: '0' }) }, { answered: true, limit: 0 }, 'server: 0 is a ceiling of nothing');
    assert.deepEqual({ ...b({ signCap: 0 }) }, { answered: true, limit: 0 }, 'browser: 0 is a ceiling of nothing');
    for (const blank of ['', null, undefined]) {
      assert.deepEqual({ ...s({ sign_cap: blank }) }, { answered: false, limit: null }, 'server: ' + JSON.stringify(blank) + ' is undecided');
      assert.deepEqual({ ...b({ signCap: blank }) }, { answered: false, limit: null }, 'browser: ' + JSON.stringify(blank) + ' is undecided');
    }
    assert.deepEqual({ ...s({}) }, { answered: false, limit: null }, 'server: a field never given is undecided');
  });

  test('4.2 an approval rule\'s threshold: 0 is 0; blank, missing or not a number ENGAGES the rule (a safety net) — both hosts agree', () => {
    const s = srv('srvRuleMatches'), b = web('ruleMatches');
    const cases = [
      ['>=', 0, true, '≥ 0 asks every valued deal'],
      ['<=', 0, false, '≤ 0 never reaches a 78,000,000 deal: 0 stays 0'],
      ['>=', '', true, 'a blank threshold is unknown, so a person looks'],
      ['<=', '', true, 'a blank threshold is unknown, so a person looks (it read as ≤ 0 and let the deal through)'],
      ['>=', null, true, 'null is a blank'],
      ['<=', null, true, 'null is a blank (it read as ≤ 0)'],
      ['>=', undefined, true, 'a threshold never given is unknown (it read as NaN and never asked)'],
      ['<=', undefined, true, 'a threshold never given is unknown'],
      ['>=', 'abc', true, 'a threshold that is not a number is unknown'],
      ['>=', 100000000, false, 'a real threshold above the deal does not ask'],
      ['<=', 100000000, true, 'a real threshold above the deal asks on ≤'],
    ];
    for (const [op, v, want, why] of cases) {
      const r = rule('r', op, v);
      assert.equal(s(r, BIG), want, 'server ' + op + ' ' + JSON.stringify(v) + ': ' + why);
      assert.equal(b(r, BIG), want, 'browser ' + op + ' ' + JSON.stringify(v) + ': ' + why);
    }
  });

  test('4.3 the review gate\'s threshold: 0 reviews every valued deal; blank, missing or not a number is the default 0, never NaN (which reviewed nothing) — both hosts', () => {
    const s = srv('srvReviewValueMet'), b = web('reviewValueMet');
    const bthr = web('reviewThresholdOf');   /* the browser's settings reader (reviewGateCfg, saveReviewGateCfg) */
    for (const [v, want] of [[0, 0], ['0', 0], [5, 5], ['', 0], [null, 0], [undefined, 0], ['abc', 0], [-3, 0]])
      assert.equal(bthr(v), want, 'browser reads ' + JSON.stringify(v) + ' as ' + want);
    const SMALL = { id: 'x', value: 0, valueType: 'standard', metadata: { currency: JX.fxHomeCode() } };
    assert.equal(s(SMALL, { value: 0 }), true, 'server: a deal of 0 meets a line of 0');
    assert.equal(b(SMALL, { value: 0 }), true, 'browser: a deal of 0 meets a line of 0');
    assert.equal(s(SMALL, { value: 1 }), false, 'server: a line of 1 is above a deal of 0');
    for (const [cfg, want] of [[{ value: 0 }, true], [{ value: 'abc' }, true], [{ value: '' }, true], [{ value: null }, true], [{}, true], [null, true], [{ value: 100000000 }, false]]) {
      assert.equal(s(BIG, cfg), want, 'server ' + JSON.stringify(cfg));
      assert.equal(b(BIG, cfg), want, 'browser ' + JSON.stringify(cfg));
    }
  });

  test('4.11 a day count from a request (agent pieces, the rebuild, a stored watch): blank and missing are the default, 0 is 0', () => {
    const d = srv('srvDaysParam');
    assert.equal(d(0, 30), 0, '0 is 0 — it read as the default');
    assert.equal(d('0', 30), 0);
    assert.equal(d(12, 30), 12);
    for (const v of ['', '  ', null, undefined, 'abc']) assert.equal(d(v, 30), 30, JSON.stringify(v) + ' is the default');
  });

  test('4.4 the deal\'s value owed: 0 and missing are the record\'s "no figure yet"; "no money passes" is said by valueType, never by 0', () => {
    const owed = srv('srvValueOwed');
    assert.equal(owed({ id: 'x', value: 0, valueType: 'standard' }), true, 'a money deal still showing 0 has not been given its figure');
    assert.equal(owed({ id: 'x', valueType: 'standard' }), true, 'missing: owed');
    assert.equal(owed({ id: 'x', value: '', valueType: 'standard' }), true, 'blank: owed');
    assert.equal(owed({ id: 'x', value: 0, valueType: 'none' }), false, 'a deal that says no money passes owes no figure, 0 or not');
    assert.equal(owed({ id: 'x', value: 1, valueType: 'standard' }), false);
  });
});

describe('Rule 4 — against a real server: 0, blank and missing on each route', () => {
  let h, W, ai;
  before(async () => {
    ai = await H.startScriptedAi();
    h = await H.startHatiWithMail({}, { ANTHROPIC_BASE_URL: ai.base });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); await ai.stop(); });

  /* the person as the server answers after each save (publicUser) */
  const capAfter = r => (r.json && r.json.user ? r.json.user.signCap : undefined);

  test('4.5 PATCH a signing cap: 0 is stored as 0, blank clears it, a missing field leaves it, a word is refused', async () => {
    const id = W.users.unrestricted.id;
    let r = await W.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: 0 } });
    assert.equal(r.status, 200, r.text);
    assert.equal(capAfter(r), 0, 'a limit of 0 stays 0 — not "not set"');
    r = await W.admin.raw('/api/users/' + id, { method: 'PATCH', body: { title: 'Counsel' } });
    assert.equal(r.status, 200, r.text);
    assert.equal(capAfter(r), 0, 'a save that does not mention the cap leaves the 0 where it was');
    r = await W.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: '' } });
    assert.equal(r.status, 200, r.text);
    assert.equal(capAfter(r), null, 'blank clears the decision');
    r = await W.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: 'lots' } });
    assert.equal(r.status, 400, 'a word is refused, never read as 0');
  });

  /* `_ruleState` is the server's own answer, handed to a reader without money rights: which value rules apply */
  const rulesSeen = async () => ((await W.novalues.json('/api/contracts/MK-B2'))._ruleState || {}).rules || [];

  test('4.6 the server\'s approval rules: a 0 threshold is 0; a blank or missing one engages', async () => {
    const approvalRules = [rule('zero-ge', '>=', 0), rule('zero-le', '<=', 0), rule('blank-le', '<=', ''),
      rule('null-le', '<=', null), rule('missing-ge', '>=', undefined), rule('high-ge', '>=', 100000000)];
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { approvalRules } });
    assert.equal(r.status, 200, r.text);
    const got = (await rulesSeen()).slice().sort();
    assert.deepEqual(got, ['blank-le', 'missing-ge', 'null-le', 'zero-ge'].sort(),
      'zero-ge applies (≥ 0), zero-le does not (0 stays 0), blank, null and missing engage, high-ge does not');
  });

  test('4.7 the server\'s review gate by value: 0 reviews, a word or a blank is the default 0 (never "review nothing")', async () => {
    const reviewSeen = async value => {
      const gate = { on: true, when: 'value' }; if (value !== undefined) gate.value = value;
      const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { approvalRules: [], reviewGate: gate } });
      assert.equal(r.status, 200, r.text);
      return ((await W.novalues.json('/api/contracts/MK-B2'))._ruleState || {}).review;
    };
    assert.equal(await reviewSeen(0), true, '0: every valued deal is reviewed');
    assert.equal(await reviewSeen(''), true, 'blank: the default 0');
    assert.equal(await reviewSeen(undefined), true, 'missing: the default 0');
    assert.equal(await reviewSeen('abc'), true, 'not a number: the default 0, never NaN (which reviewed nothing)');
    assert.equal(await reviewSeen(100000000), false, 'a real threshold above the deal: no review');
  });

  test('4.8 a watch\'s day window: 0 days stays 0; blank and missing take the default — renewal and obligation alike', async () => {
    const make = async (kind, params) => {
      const r = await W.unrestricted.raw('/api/me/watches', { method: 'POST', body: { kind, params } });
      assert.equal(r.status, 200, r.text);
      const w = r.json.watch;
      await W.unrestricted.raw('/api/me/watches/' + w.id, { method: 'DELETE' });
      return w.params.days;
    };
    assert.equal(await make('renewal', { days: 0 }), 0, 'renewal within 0 days is the day itself — it read as 60');
    assert.equal(await make('renewal', { days: '' }), 60, 'renewal, blank: the default 60');
    assert.equal(await make('renewal', { days: null }), 60, 'renewal, null: the default 60');
    assert.equal(await make('renewal', {}), 60, 'renewal, missing: the default 60');
    assert.equal(await make('obligation', { days: 0 }), 0, 'obligation within 0 days: 0');
    assert.equal(await make('obligation', { days: '' }), 7, 'obligation, blank: the default 7 — it read as 0');
    assert.equal(await make('obligation', { days: null }), 7, 'obligation, null: the default 7 — it read as 0');
    assert.equal(await make('obligation', {}), 7, 'obligation, missing: the default 7');
  });

  test('4.9 the review reminder: "0 days" only when 0 was said; blank, null and missing say nothing about days', async () => {
    const say = async days => {
      h.mail.reset();
      const body = { reviewerId: W.users.unrestricted.id, reminder: true }; if (days !== undefined) body.days = days;
      const r = await W.admin.raw('/api/contracts/MK-B2/review-request', { method: 'POST', body });
      assert.equal(r.status, 200, r.text);
      const m = h.mail.sent.find(x => /review/i.test(x.subject));
      assert.ok(m, 'the reminder was sent');
      return m.text;
    };
    assert.match(await say(0), /with you for 0 days/, '0 is a count');
    assert.match(await say(3), /with you for 3 days/);
    for (const d of [null, '', undefined]) {
      assert.doesNotMatch(await say(d), /with you for/, JSON.stringify(d) + ' says no count (it said "for 0 days")');
    }
  });

  test('4.10 the renewal adviser is handed the notice period as stated: a number when the paper gives one, null when it does not — never 0 for "not said"', async () => {
    const put = (id, meta) => H.plantContract(h, W.admin, {
      id, name: 'Notice fixture ' + id, counterparty: 'Nandi Dairy', folder: H.FOLDER_A, status: 'Signed', fields: {},
      metadata: { expiryDate: isoDay(75), renewalType: 'auto-renew', ...meta }, obligations: [], audit: [], rounds: [],
      versions: [], signatures: [], comments: [], searchText: 'This agreement renews unless either party gives notice. '.repeat(6) });
    const ADVICE = { verdict: 'unclear', headline: 'Not enough to go on.', because: ['The notice is not stated.'], pushOn: [], watchIf: '' };
    const signalsOf = async id => { ai.script([{ type: 'tool_use', id: 'tu_rn', name: 'renewal_advice', input: ADVICE }]);
      const r = await W.admin.raw('/api/ai/renewal', { method: 'POST', body: { id, force: true } });
      assert.equal(r.status, 200, r.text); return r.json.advice.signals; };
    await put('MK-N30', { noticePeriodDays: 30 });
    await put('MK-NMISS', {});
    await put('MK-NBLANK', { noticePeriodDays: '' });
    const s30 = await signalsOf('MK-N30');
    assert.equal(s30.noticePeriodDays, 30);
    assert.equal(s30.decideBy, isoDay(45));
    for (const id of ['MK-NMISS', 'MK-NBLANK']) {
      const s = await signalsOf(id);
      assert.equal(s.noticePeriodDays, null, id + ': no notice stated is said as null (it was handed over as 0 days)');
      assert.equal(s.decideBy, isoDay(75), id + ': with none stated the decision falls on the end day');
    }
  });
});
