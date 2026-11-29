/* ============================================================
   F219 — the renewal adviser (W2-4, the gap-map order)
   ============================================================
   HaTi has sent renewal alarms since the sweep was built. An alarm says a
   date is coming; it does not say what to do about it, and "renew,
   renegotiate or let it lapse" is the actual decision somebody has to make
   — usually without re-reading the contract. This turns the alarm into a
   recommendation with its reasons named, and puts the way to act on it one
   press away.

   The rules pinned here:
   - THE DATES ARE NOT THE MODEL'S. Every fact the recommendation rests on is
     computed from the stored record and handed over as `signals`; the model
     weighs them and writes sentences. A confident wrong date is the one
     failure this feature cannot afford, so it is never asked for one.
   - THE CARD IS DRAWN BY THE DATES, not by the AI: renewalWindow decides
     whether it appears, and a workspace with no Copilot key still gets the
     card, the dates and the button.
   - A PROPOSAL, NOT A DECISION. Nothing renews, cancels or drafts anything;
     "Start the renewal" opens the family machinery's OWN dialog with the
     kind preselected — one creation door, not a second.
   - IT NEVER TRAVELS: our advice about their paper is stripped from the
     share payload, from PUT and from the client's save, like the brief.
   - AN AMENDMENT DOES NOT RENEW ITSELF, and a draft, declined or archived
     agreement is not up for renewal. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, startScriptedAi, seedWorkspace, FOLDER_A, plantContract } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const isoDay = off => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ADVICE = {
  verdict: 'renegotiate',
  headline: 'Worth renewing, but push on the payment days before you do.',
  because: ['They took 45 days to pay against your 30-day standard.', 'The value has not moved in two years.'],
  pushOn: ['Payment terms', 'Liability cap'],
  watchIf: 'They agree to 30 days without a price rise.',
};
const tu = input => [{ type: 'tool_use', id: 'tu_rn', name: 'renewal_advice', input }];

describe('F219 — the adviser, against a real server', () => {
  let ai, h, W;
  /* planted: the server no longer lets a save say this (Deep Check round 5) */
  const put = (id, over) => plantContract(h, W.admin, {
    id, name: over.name || ('Renewal fixture ' + id), counterparty: 'Nandi Dairy',
    folder: FOLDER_A, status: 'Signed', fields: {}, metadata: {}, obligations: [],
    audit: [], rounds: [], versions: [], signatures: [], comments: [],
    searchText: 'This supply agreement runs for two years and renews unless either party gives notice. '.repeat(6),
    ...over });

  before(async () => {
    ai = await startScriptedAi();
    h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await seedWorkspace(h, { contracts: [] });
    await put('MK-RN-1', { name: 'Raw milk collection',
      metadata: { expiryDate: isoDay(75), noticePeriodDays: 30, renewalType: 'auto-renew' },
      rounds: [{ n: 1, at: isoDay(-400), status: 'closed' }],
      obligations: [{ id: 'o1', desc: 'Quarterly volume report', due: isoDay(-3), status: 'open' }] });
  });
  after(async () => { await h.stop(); await ai.stop(); });

  test('the signals are computed from the record — the model is never asked for a date', async () => {
    ai.script(tu(ADVICE));
    const r = await W.admin.json('/api/ai/renewal', { method: 'POST', body: { id: 'MK-RN-1' } });
    const sig = r.advice.signals;
    assert.equal(sig.expiry, isoDay(75), 'the effective expiry, family-aware');
    assert.equal(sig.decideBy, isoDay(45), 'expiry minus the 30 days notice — computed here, not guessed there');
    assert.equal(sig.daysToDecision, 45);
    assert.equal(sig.renewalType, 'auto-renew');
    assert.equal(sig.overdueObligations, 1, 'what is still owed is a reason to think twice');
    assert.equal(sig.roundsNegotiated, 1);
    const sent = ai.calls[ai.calls.length - 1].raw;
    assert.ok(sent.includes(isoDay(45)), 'and the dates are HANDED to the model');
    assert.match(sent, /never restate a date differently|use them as given/i,
      'with an instruction not to restate them');
  });

  test('the recommendation comes back whole and is cached until the facts move', async () => {
    const before = ai.calls.length;
    const again = await W.admin.json('/api/ai/renewal', { method: 'POST', body: { id: 'MK-RN-1' } });
    assert.equal(again.cached, true);
    assert.equal(ai.calls.length, before, 'unchanged facts are paid for once');
    assert.equal(again.advice.data.verdict, 'renegotiate');
    assert.equal(again.advice.data.pushOn.length, 2);

    /* MOVE A FACT AND IT REGENERATES BY ITSELF. Ticking off the overdue
       commitment is the realistic case — and the one an executed contract
       actually allows, since obligations are deliberately outside the
       post-signature immutability rule (they are kept BESIDE the wording,
       not part of it). The advice was resting on that overdue item, so it
       must not go on saying so once it is done. */
    ai.script(tu({ ...ADVICE, verdict: 'renew', headline: 'Carry on as it stands.' }));
    const c = await W.admin.json('/api/contracts/MK-RN-1'); const v = c._v;
    delete c._v; delete c._brief; delete c._renewalAdvice;
    c.obligations = [{ ...c.obligations[0], status: 'done' }];
    await W.admin.json('/api/contracts/MK-RN-1', { method: 'PUT', body: { contract: c, baseVersion: v } });
    const moved = await W.admin.json('/api/ai/renewal', { method: 'POST', body: { id: 'MK-RN-1' } });
    assert.notEqual(moved.cached, true, 'a settled commitment is a changed question');
    assert.equal(moved.advice.signals.overdueObligations, 0);
    assert.equal(moved.advice.data.verdict, 'renew');
  });

  test('it rides the record as transport, and a viewer may read it', async () => {
    const c = await W.admin.json('/api/contracts/MK-RN-1');
    assert.ok(c._renewalAdvice, 'carried on the full record');
    assert.equal(c._renewalAdvice.data.verdict, 'renew');
    const asViewer = await W.novalues.json('/api/contracts/MK-RN-1');
    assert.ok(asViewer._renewalAdvice, 'a colleague reads the recommendation');
    assert.equal(asViewer._renewalAdvice.signals.valueInWorkspaceCurrency, undefined,
      'but not the money inside it, if money is not theirs to see');
  });

  test('generating is editor-and-up, and scope is scope', async () => {
    await W.admin.json('/api/users', { method: 'POST', body: {
      name: 'Read Only Two', email: 'viewer2@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    const v = h.client('viewer2');
    await v.json('/api/login', { method: 'POST', body: { email: 'viewer2@example.co.ke', password: 'temporary-pass-1' } });
    const refused = await v.raw('/api/ai/renewal', { method: 'POST', body: { id: 'MK-RN-1' } });
    assert.equal(refused.status, 403, 'it spends Copilot money');
    const outOfScope = await W.restricted.raw('/api/ai/renewal', { method: 'POST', body: { id: 'MK-NOPE' } });
    assert.equal(outOfScope.status, 404);
  });

  test('our advice about their paper never travels to them', async () => {
    const full = await W.admin.json('/api/contracts/MK-RN-1');
    delete full._v;
    const mk = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland Corporate Ltd', contract: full },
      recipient: { name: 'Outside Advisor', email: 'advisor@example.co.ke' }, channel: 'link', purpose: 'view' } });
    const token = (mk.token || (mk.link || '').split('share=')[1] || '').replace(/^t:/, '');
    const pub = h.client('public');
    const r = await pub.raw('/api/shares/' + encodeURIComponent(token));
    assert.equal(r.status, 200);
    assert.ok(!r.text.includes('Carry on as it stands'), 'the recommendation is stripped');
    assert.ok(!/_renewalAdvice/.test(r.text), 'not even as an empty field');
  });

  test('a forged recommendation pushed through a save is ignored', async () => {
    const c = await W.admin.json('/api/contracts/MK-RN-1'); const v = c._v;
    delete c._v; delete c._brief;
    c._renewalAdvice = { v: 1, data: { verdict: 'lapse', headline: 'FORGED' } };
    await W.admin.json('/api/contracts/MK-RN-1', { method: 'PUT', body: { contract: c, baseVersion: v } });
    const again = await W.admin.json('/api/contracts/MK-RN-1');
    assert.equal(again._renewalAdvice.data.headline, 'Carry on as it stands.', 'the table answers, not the record');
    assert.ok(!JSON.stringify(again).includes('FORGED'));
  });
});

describe('F219 — the window, and the card it draws', () => {
  test('renewalWindow is the one reading, and it refuses what is not up for renewal', () => {
    const ob = read('js/obligations.js');
    const fn = ob.slice(ob.indexOf('function renewalWindow'), ob.indexOf('function renewalDecisionsDue'));
    assert.match(fn, /c\.parentId \|\| c\.archived/, 'an amendment does not renew itself; a filed-away one is not up');
    assert.match(fn, /c\.status==='Declined' \|\| c\.status==='Draft'/, 'nor a draft or a dead deal');
    assert.match(fn, /effectiveExpiry/, 'family-aware — a signed amendment moves it');
    assert.match(fn, /missed: days<0/, 'a passed deadline stays ON the card, where it matters most');
    /* WIDENED 20 Aug 2026, owner-reported: renewal choices were offered on a
       contract uploaded that morning. The gate was "not a draft, not
       declined", which let through everything still being negotiated. */
    assert.match(fn, /if\(!renewalInForce\(c\)\) return null;/,
      'only an agreement in force is up for renewal');
    assert.match(ob, /function renewalInForce/, 'and the reading is named once');
    assert.match(ob, /negoExecuted/,
      'in force is the executed reading, so paper executed OUTSIDE HaTi still gets the card');
    assert.match(fn, /predatesRecord: before/,
      'a deadline older than the record is reported as such, never as a miss');
    assert.match(fn, /inWindow: days<=RENEWAL_WINDOW_DAYS/, 'one named threshold, not a number inline');
    assert.match(ob, /const RENEWAL_WINDOW_DAYS = 90;/, 'the same 90 days the first reminder email uses');
  });

  test('the date names where it came from, and quotes the contract when it can (20 Aug 2026)', () => {
    /* Owner-reported: "The decision date was 3 June 2026, 78 days ago" is a
       conclusion with every input hidden — you cannot tell whether it is right
       and you cannot tell what to correct if it is wrong. */
    const ai = read('js/ai.js');
    const fn = ai.slice(ai.indexOf('function renewalCardHtml'), ai.indexOf('function renderRenewalSection'));
    assert.match(fn, /sourceSpans\)\|\|\{\}\)\.noticePeriodDays/,
      'the quote is the one the document read already filed — never a new claim about the wording');
    assert.match(fn, /rn_from_quote/, 'with a phrase on file it quotes the contract');
    assert.match(fn, /rn_from_terms/, 'without one it says where the number is recorded instead');
    assert.ok(!/rn_from_quote[\s\S]{0,200}\bquote\?''/.test(fn));
    assert.match(fn, /const quote=span\?/,
      'and it never invents a quote — no phrase on file, no quotation marks');
    assert.match(fn, /rn_fix_terms/, 'and it says what to correct');
    assert.match(fn, /rn_before_filed/, 'a deadline older than the record says so in its own words');
  });

  test('a failure states itself where the reader is looking, and cannot take the column down', () => {
    const ai = read('js/ai.js');
    const run = ai.slice(ai.indexOf('async function runRenewalAdvice'), ai.indexOf('const RN_TONE'));
    assert.match(run, /c\._renewalAdviceError=i18t\('rn_no_ai'\)/, 'no key is recorded, not only toasted');
    assert.match(run, /c\._renewalAdviceError=i18t\('rn_advice_failed'\)/, 'and so is a refusal');
    assert.match(run, /c\._renewalAdvice=r\.advice; c\._renewalAdviceError='';/,
      'arriving advice clears it');
    const rs = ai.slice(ai.indexOf('function renderRenewalSection'), ai.indexOf('function renderRenewalSection') + 1800);
    assert.match(rs, /try\{ host\.innerHTML=renewalCardHtml\(c,\{bare(?:,compact)?\}\); \}/,
      'a draw failure never escapes this card');
    assert.match(rs, /rn_card_broken/, 'it says so, with a way forward');
    const ct = read('js/views/contract.js');
    const side = ct.slice(ct.indexOf('function renderKeyTermsSide'), ct.indexOf('\n}', ct.indexOf('function renderKeyTermsSide')));
    assert.match(side, /id="family-section" class="kt-side-card empty:hidden"/,
      'an empty card draws nothing rather than an empty bordered box');
    assert.match(side, /try\{ if\(window\.renderFamilySection\)/,
      'and the family card draws even when the renewal card did not');
  });

  test('the card draws from the dates, so no Copilot key still leaves it useful', () => {
    const ai = read('js/ai.js');
    const fn = ai.slice(ai.indexOf('function renewalCardHtml'), ai.indexOf('function renderRenewalSection'));
    assert.match(fn, /if\(!w\|\|!w\.inWindow\) return '';/, 'outside the window the column is what it always was');
    assert.match(fn, /rn_not_asked/, 'with no advice yet it says what asking would buy');
    assert.match(fn, /data-rn-start/, 'and the way to act is there either way');
    assert.ok(fn.indexOf('rn_decide_by') < fn.indexOf('a?`'),
      'the DATES print before the opinion — the fact leads');
  });

  test('"Start the renewal" opens the family machinery, not a second creation path', () => {
    const ai = read('js/ai.js');
    /* RE-POINTED IN PLACE 4 Oct 2026 (f475): the press goes through
       renewalStartPaper, which still opens THIS dialog with Renewal chosen —
       now carrying the recorded reason as its note, and landing a
       renegotiation on its negotiation. */
    assert.match(ai, /openCreateAmendmentModal\(c,land,\{ relation:'renewal', note:/);
    assert.ok(!/createAmendment\(/.test(ai), 'js/ai.js never mints a contract of its own');
    const fam = read('js/family.js');
    assert.match(fam, /const relOpen = \(opts && isRelation\(opts\.relation\)\) \? opts\.relation : 'amendment';/,
      'the dialog gained a preselect and defaults exactly as before');
  });

  /* RE-POINTED IN PLACE 1 Oct 2026 (Read Down, owner's yes): the renewal
     question stopped leading the stack as a card of its own and became the end
     of "Dates and renewal" — drawn under the dates it is worked out from, BARE,
     and filled by the painter that writes that group. It still comes before
     the family it belongs to, which is drawn further down the sheet. */
  test('the card is mounted on the Overview, under the dates and above the family', () => {
    const ct = read('js/views/contract.js');
    const strip = x => x.replace(/\/\*[\s\S]*?\*\//g, '');
    const body = name => { const at = ct.indexOf('function ' + name + '(');
      return strip(ct.slice(at, ct.indexOf('\n}', at))); };
    const terms = body('ktOverviewTermsHtml');
    assert.match(terms, /id="renewal-host" class="empty:hidden" data-bare="1"/,
      'the host is drawn in the dates group, asking for no box');
    assert.match(body('renderKeyTerms'), /renderRenewalSection\(c\)/,
      'and the painter that wrote it fills it');
    assert.match(body('renderKeyTermsSide'), /renderRenewalSection\(c\)/,
      'the side still repaints it after its own acts');
    assert.ok(!/renewal-host/.test(body('renderKeyTermsSide')),
      'and no longer draws a second home for it');
    assert.match(body('renderKeyTermsSide'), /family-section/, 'the family is the side\'s');
  });

  test('the feature is metered under its own name, and the words are in both languages', () => {
    assert.match(read('server/server.js'), /renewal: 'Renewal adviser'/,
      'named on arrival so its spend never lands in Other');
    const i18n = read('js/i18n.js');
    for (const k of ['rn_title', 'rn_decide_by', 'rn_missed', 'rn_ask', 'rn_start', 'rn_no_ai',
      'rn_verdict_renew', 'rn_verdict_renegotiate', 'rn_verdict_lapse', 'rn_verdict_unclear'])
      assert.equal((i18n.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

/* The renewal card lives on contracts that are usually SIGNED — that is what
   a renewal is — so the sealed-record rule matters more here than anywhere.
   Asking for advice must never put a red "Save failed" over the advice it
   just delivered. The behaviour is pinned in f213 beside the brief, which
   shares the one helper; this is the claim from this feature's own chair. */
describe('F219 — asking for advice writes nothing to a sealed record', () => {
  test('the ask goes through aiNoteRead and saves nothing itself', () => {
    const src = read('js/ai.js');
    const i = src.indexOf('async function runRenewalAdvice(');
    assert.ok(i > 0);
    const body = src.slice(i, src.indexOf('\nconst RN_TONE', i));
    assert.match(body, /aiNoteRead\(/);
    assert.ok(!/\bpersist\(/.test(body),
      'a renewal is asked about on signed paper, where a save is refused outright');
  });
});
