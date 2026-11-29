/* ============================================================
   F218 — money in its own currency (W2-1, the gap-map order)
   ============================================================
   Owner-ruled 19 Aug 2026: "i would want for the contract to be converted to
   local currency when it comes to reporting so the dashboards or reporting
   have one currency." Before this, every amount was SUMMED as though it were
   the workspace currency — a USD 40,000 contract added 40,000 shillings to
   the headline figure, which is a wrong number wearing a right number's
   clothes.

   What is true now:
   - REPORTING converts. Dashboards, stats, analytics and the monthly letter
     carry ONE figure in the workspace currency, each foreign contract
     converted at the admin's dated rate.
   - A CONTRACT'S OWN PAGE keeps its own currency. Nothing stored is ever
     rewritten.
   - NO RATE IS EVER GUESSED. A currency with no rate on file is left OUT of
     the converted figure and the leaving-out is reported (fxMissing), never
     silently trimmed.
   - THE GUARDS COMPARE LIKE WITH LIKE. A signing limit is in the workspace
     currency, so the contract converts before it is measured — and where it
     cannot be converted the signature is REFUSED, because on a signature an
     unanswerable question errs toward the human.
   - ONE ARITHMETIC, TWO HOSTS. The conversion lives once in
     js/jurisdiction.js; the server injects its own readers. A client/server
     twin of a money formula is the recorded defect class.
   - THE RATES ARE ADMIN-SET AND DATED — never fetched from an outside
     service, so no figure moves unless an admin decided it should. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, FOLDER_A, plantContract } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('F218 — the model, on its own', () => {
  const jx = require('../js/jurisdiction.js');
  let rates = {};
  before(() => {
    jx.fxSetRatesReader(() => rates);
    jx.fxSetHomeReader(() => 'KES');
  });

  test('a contract with no currency of its own is home currency — yesterday\'s behaviour exactly', () => {
    assert.equal(jx.contractCurrency({ value: 1000 }), 'KES');
    assert.equal(jx.fxHomeValue({ value: 1000 }), 1000, 'unchanged, unconverted, no rate needed');
    assert.equal(jx.fxHome({ value: 1000 }).converted, false);
  });

  test('prose, blanks and typos in the currency field fall back to home rather than breaking', () => {
    for (const bad of ['', '  ', 'dollars', 'US$', 'KES ', 'k'])
      assert.equal(jx.contractCurrency({ value: 5, metadata: { currency: bad } }), 'KES', JSON.stringify(bad));
    assert.equal(jx.contractCurrency({ value: 5, metadata: { currency: ' usd ' } }), 'USD',
      'a real code is read whatever the spacing or case');
  });

  test('with a rate on file a foreign contract converts; without one it is LEFT OUT and named', () => {
    const usd = { value: 40000, metadata: { currency: 'USD' } };
    const none = jx.fxHome(usd);
    assert.equal(none.missing, true, 'no rate — nothing is guessed');
    assert.equal(none.v, 0, 'and it contributes nothing to a total');
    assert.deepEqual(jx.fxMissing([{ ...usd, status: 'Draft' }]), { USD: 1 }, 'the omission is reportable');

    rates = { USD: { rate: 129.5, at: '2026-08-19' } };
    const conv = jx.fxHome(usd);
    assert.equal(conv.converted, true);
    assert.equal(conv.v, Math.round(40000 * 129.5));
    assert.equal(conv.at, '2026-08-19', 'a rate is a claim WITH A DATE');
    assert.deepEqual(jx.fxMissing([{ ...usd, status: 'Draft' }]), {}, 'nothing is left out any more');
  });

  test('the contract\'s own print keeps its own currency', () => {
    assert.match(jx.fmtMoneyOf({ value: 40000, metadata: { currency: 'USD' } }), /^USD /);
    assert.match(jx.fmtMoneyOf({ value: 40000 }), /^KES /);
  });

  test('declined and archived contracts are not counted as "left out"', () => {
    rates = {};
    const eur = { value: 10, metadata: { currency: 'EUR' } };
    assert.deepEqual(jx.fxMissing([{ ...eur, status: 'Declined' }]), {});
    assert.deepEqual(jx.fxMissing([{ ...eur, status: 'Draft', archived: { at: 'x' } }]), {});
    assert.deepEqual(jx.fxMissing([{ ...eur, status: 'Draft', value: 0 }]), {}, 'nor an unvalued one');
  });
});

/* ============================================================
   F218 — AND THE SHORT PRINT STATES ITS OWN CURRENCY TOO
   ============================================================
   Found 19 Aug 2026, photographing the register with a euro contract on it:
   the row read "KES 420K" over an agreement written in euros. The LONG print
   (fmtMoneyOf) got the rule the day W2-1 shipped and every SHORT print — the
   one a table cell, a queue card, a map node and the Copilot's own contract
   row actually use — went on stating the workspace currency over a foreign
   amount. The aggregate beneath it was right all along (it converts), so the
   page showed a true total over an untrue row, which is the worse of the two
   ways to be wrong about money.

   THE RULE IS THE SAME ONE, SAID ONCE MORE: a contract's own surface states
   the contract's own currency; anything that ADDS contracts up converts. */
describe('F218 — the rate is chosen from a list, not recalled from memory', () => {
  /* Owner-asked 19 Aug 2026: "there should be a search for currency where
     options are available and you should have a button to add more currencies
     in case you have contracts from other currencies."

     The box was a bare three-letter field, so setting a rate meant knowing the
     ISO code by heart, and one row with a Save on it gave no sign that a
     workspace can hold as many rates as it has currencies. */
  const jx = require('../js/jurisdiction.js');

  test('the list offers a code AND an English name, because half of them are dollars', () => {
    assert.ok(jx.FX_CURRENCIES.USD && jx.FX_CURRENCIES.AUD && jx.FX_CURRENCIES.SGD,
      'the dollars are all there to be told apart');
    assert.equal(jx.fxCurrencyName('usd'), 'US dollar', 'and case is not the reader\'s problem');
    assert.equal(jx.fxCurrencyName('ZZZ'), '', 'an unknown code has no name, and says so by silence');
  });

  test('THE CURRENCIES THIS BOOK USES COME FIRST', () => {
    /* The owner's "in case you have contracts from other currencies", answered
       with this workspace's own facts rather than with a longer alphabet: the
       lead comes from fxMissing, the same reading every surface uses to say
       what was left out of a converted figure. */
    const codes = jx.fxPickerCodes({ rates: {}, missing: { MWK: 2, JPY: 1 } });
    assert.deepEqual(codes.slice(0, 2), ['MWK', 'JPY'],
      'what the book is written in leads, in the order fxMissing reports');
    assert.ok(codes.length > 20, 'and the rest of the world follows');
  });

  test('what is already on file, and the home currency, are not offered again', () => {
    const codes = jx.fxPickerCodes({ rates: { USD: { rate: 129 } }, missing: {} });
    assert.ok(!codes.includes('USD'), 'a rate that is set is set');
    assert.ok(!codes.includes(jx.fxHomeCode()), 'and nobody converts the home currency to itself');
    assert.equal(new Set(codes).size, codes.length, 'no code is offered twice');
  });

  test('it OFFERS, it does not refuse', () => {
    /* A counterparty who invoices in something nobody listed must still be
       payable: the field stays ordinary text and the route still takes any
       three-letter code. What the list changes is how easy the common case is,
       never what is possible. */
    const set = read('js/views/settings.js');
    assert.match(set, /<input id="st-fx-code" type="text" list="st-fx-codes"/,
      'a search with options, not a dropdown of permitted values');
    assert.match(set, /if\(!\/\^\[A-Z\]\{3\}\$\/\.test\(code\)\) return stDrawerRefuse/,
      'and the only refusal is still "that is not a currency code"');
    assert.match(set, /const code=\(typed\.match\(\/\^\[A-Z\]\{3\}\\b\/\)\|\|\[typed\]\)\[0\];/,
      'a reader who picks "USD — US dollar" from the list has picked USD');
  });

  test('and a button says there can be more than one', () => {
    const set = read('js/views/settings.js');
    assert.match(set, /id="st-fx-add"/, 'an explicit door to add another');
    assert.match(set, /id="st-fx-row" hidden/, 'the row is behind it');
    assert.match(set, /if\(fxRow && !fxHas\) fxRow\.hidden=false;/,
      'except with nothing on file, where a button to reveal the only content buys nothing');
    assert.match(set, /if\(row && rate!==null\) row\.hidden=true;/,
      'and it closes behind a save, so the list of what is set is what the panel reads as');
  });

  test('the words exist in both languages', () => {
    const i18n = read('js/i18n.js');
    for (const k of ['st_fx_add', 'st_fx_code_ph', 'st_fx_needed_one', 'st_fx_needed_other'])
      assert.equal((i18n.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

describe('F218 — the short print states its own currency too', () => {
  const jx = require('../js/jurisdiction.js');

  test('the compact form carries the contract\'s own code', () => {
    assert.equal(jx.fmtMoneyShortOf({ value: 420000, metadata: { currency: 'EUR' } }), 'EUR 420K');
    assert.equal(jx.fmtMoneyShortOf({ value: 18500000, metadata: { currency: 'EUR' } }), 'EUR 18.50M');
    assert.match(jx.fmtMoneyShortOf({ value: 420000 }), /^KES /, 'no currency of its own is home currency, unchanged');
  });

  test('the workspace-currency form is untouched — a threshold is not a contract', () => {
    assert.match(jx.fmtMoneyShort(5000000), /^KES 5M$/,
      'approval thresholds, signing caps and fee estimates are stated in the workspace currency and always were');
  });

  /* THE SWEEP. The defect was never one file — it was every screen that
     prints one contract's amount, and the fix had to reach all of them. This
     fails on the next one written the old way. */
  test('no screen prints one contract\'s amount in the workspace currency', () => {
    const dirs = ['js', 'js/views'];
    const bad = [];
    for (const d of dirs)
      for (const f of fs.readdirSync(path.join(ROOT, d)).filter(n => n.endsWith('.js'))) {
        const rel = d + '/' + f;
        const src = read(rel).replace(/\/\*[\s\S]*?\*\//g, ' ');
        for (const m of src.matchAll(/fmtMoney(Short)?\(c\.value\)/g)) {
          /* the guarded form names the per-contract function first and falls
             back only where the module is absent — that one is correct */
          const before = src.slice(Math.max(0, m.index - 70), m.index);
          if (!/fmtMoney(Short)?Of\(c\)\s*:\s*$/.test(before)) bad.push(rel + ' — ' + m[0]);
        }
      }
    assert.deepEqual(bad, [],
      'a contract states its own currency; only figures that add contracts up convert');
  });
});

describe('F218 — the server reports one currency', () => {
  let h, W;
  /* planted: the server no longer lets a save say this (Deep Check round 5) */
  const put = (id, over) => plantContract(h, W.admin, {
    id, name: over.name || ('FX fixture ' + id), counterparty: 'Global Freight Ltd',
    folder: FOLDER_A, status: 'Signed', fields: {}, metadata: {}, obligations: [],
    audit: [], rounds: [], versions: [], signatures: [], comments: [], ...over });

  before(async () => {
    h = await startHati();
    W = await seedWorkspace(h, { contracts: [] });   // an empty book, so the sums are ours
    // distinct counterparties, so the by-party roll-up below measures ONE of them
    await put('MK-FX-HOME', { value: 1000000, name: 'Local haulage', counterparty: 'Rift Valley Transporters' });
    await put('MK-FX-USD', { value: 40000, name: 'Cross-border freight', metadata: { currency: 'USD' } });
  });
  after(async () => { await h.stop(); });

  test('with no rate on file the foreign contract is left out — and the figure says so', async () => {
    const s = await W.admin.json('/api/stats');
    assert.equal(s.totalValue, 1000000, 'the dollar contract is NOT added as though it were shillings');
    assert.deepEqual(s.fxMissing, { USD: 1 }, 'and the omission travels, so a screen can say it');
  });

  test('setting a rate moves every reporting figure, and clears the omission', async () => {
    await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: 129.5 } });
    const s = await W.admin.json('/api/stats');
    assert.equal(s.totalValue, 1000000 + Math.round(40000 * 129.5), 'one figure, one currency');
    assert.deepEqual(s.fxMissing, {}, 'nothing is left out any more');
    const a = await W.admin.json('/api/analytics');
    const party = a.byParty.find(p => p.counterparty === 'Global Freight Ltd');
    assert.equal(party.val, Math.round(40000 * 129.5), 'the analytics roll-ups convert too');
    assert.deepEqual(a.fxMissing, {});
  });

  test('the rate is stored with the day it was set, and only an admin may set it', async () => {
    const boot = await W.admin.json('/api/bootstrap');
    const r = (boot.settings.fxRates || {}).USD;
    assert.equal(r.rate, 129.5);
    assert.match(r.at, /^\d{4}-\d{2}-\d{2}$/, 'a rate is a claim with a date');
    const asEditor = await W.unrestricted.raw('/api/settings/fx-rates', { method: 'PUT', body: { code: 'EUR', rate: 140 } });
    assert.equal(asEditor.status, 403, 'an exchange rate moves every figure — admin only');
  });

  test('nonsense is refused rather than stored', async () => {
    for (const body of [{ code: 'US', rate: 1 }, { code: 'USDD', rate: 1 }, { code: 'EUR', rate: -3 }]) {
      const r = await W.admin.raw('/api/settings/fx-rates', { method: 'PUT', body });
      assert.equal(r.status, 400, JSON.stringify(body));
    }
    const own = await W.admin.raw('/api/settings/fx-rates', { method: 'PUT', body: { code: 'KES', rate: 1 } });
    assert.equal(own.status, 400, 'the workspace currency needs no rate');
  });

  test('removing a rate puts that currency back to honestly left out', async () => {
    await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: null } });
    const s = await W.admin.json('/api/stats');
    assert.equal(s.totalValue, 1000000);
    assert.deepEqual(s.fxMissing, { USD: 1 });
  });

  test('an ordinary settings save cannot silently revert the rates', async () => {
    await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: 130 } });
    await W.admin.json('/api/settings', { method: 'PUT', body: { somethingElse: true } });
    const boot = await W.admin.json('/api/bootstrap');
    assert.equal((boot.settings.fxRates || {}).USD.rate, 130,
      'a stale blob save that reverted a rate would move every figure in the workspace');
  });

  test('the STORED value is never rewritten — only what the screens say about it', async () => {
    const c = await W.admin.json('/api/contracts/MK-FX-USD');
    assert.equal(c.value, 40000, 'the contract still holds what the paper says');
    assert.equal(c.metadata.currency, 'USD');
  });
});

describe('F218 — the guards compare like with like', () => {
  test('the signing cap converts, and refuses rather than guesses', () => {
    const src = read('js/approvals.js');
    const fn = src.slice(src.indexOf('function signCapBlocker'), src.indexOf('function signCapLadder'));
    /* f1192: measured through approvalValueView(c), which is the contract itself unless it is an unvalued amendment */
    assert.match(fn, /const cv=approvalValueView\(c\);[\s\S]*fxHome\(cv\)/, 'the contract is converted before it is measured');
    assert.match(fn, /if\(h\.missing\) return \{ key:'signcap'/,
      'no rate = a refusal in words, never a silent pass');
    const rule = src.slice(src.indexOf("case 'value':"), src.indexOf("case 'value':") + 420);
    assert.match(rule, /if\(h\.missing\) return true;/,
      'an approval rule is a safety net, so the unknown case ENGAGES it');
  });

  test('the server\'s own signing wall does the same, off the STORED record', () => {
    const srv = read('server/server.js');
    /* ---- THE WINDOW ENDS WHERE THE GUARD ENDS, NOT AT A ROUND NUMBER ----
       This was a character count, and it has now been outgrown TWICE: 2600, then
       4200, each time by a fix writing down its own reasoning inside the guard —
       which is exactly what this codebase asks a fix to do. A window measured in
       characters fails for the one reason that should never fail a test: somebody
       explained themselves at length.
       Anchored on the guard's own closing refusal instead. Every claim below is
       unchanged; only what counts as "the guard" is now read off the code rather
       than guessed. */
    const gStart = srv.indexOf('function srvSignCapRefusal(');   /* the one reading since Deep Check R6-4 */
    const gEnd = srv.indexOf('contractValue', gStart);
    const guard = srv.slice(gStart, gEnd > gStart ? gEnd + 200 : gStart + 6000);
    /* CLAIM REVERSED IN PLACE (launch audit, 21 Aug 2026). This pinned the exact
       line `const meta = (prev && prev.metadata) || (c && c.metadata) || {};`,
       and that line did the OPPOSITE of the claim printed beside it the moment
       the stored record had no metadata object — the ordinary shape of a
       template-made contract. The falsy stored half fell through to the
       REQUEST's own currency, so a capped signer could send their signature and
       `metadata:{currency:'TZS'}` together and a sub-1 rate shrank the contract
       under their cap. The CLAIM was right and the code was wrong; the claim
       stands and the pin now describes a guard that honours it. */
    assert.ok(!/const meta = \(prev && prev\.metadata\) \|\| \(c && c\.metadata\) \|\| \{\};/.test(guard),
      'the request\'s own currency must never be the sole source — that is the bypass');
    /* f1192: pv/cv are srvApprovalValueView of the stored and the asked record */
    assert.match(guard, /pv = prev \? srvApprovalValueView\(prev\) : prev/);
    assert.match(guard, /convStored = convOf\(pv && pv\.metadata\)/,
      'the stored record is read, like the value beside it');
    assert.match(guard, /convAsked = convOf\(cv && cv\.metadata\)/,
      'and the incoming one too, so a dearer currency declared in this save is not under-counted');
    assert.match(guard, /find\(x => x\.missing\)/,
      'either reading missing a rate is a refusal — the claimed currency must not become a pass');
    assert.match(guard, /conv\.missing/, 'and an unconvertible contract is refused, not waved through');
  });

  test('ONE arithmetic, two hosts — the server injects readers, it does not re-implement', () => {
    const srv = read('server/server.js');
    assert.match(srv, /fxSetRatesReader\(/); assert.match(srv, /fxSetHomeReader\(/);
    assert.match(srv, /require\('\.\.\/js\/jurisdiction\.js'\)/);
    const own = srv.slice(srv.indexOf('fxSetRatesReader('), srv.length);
    assert.ok(!/function fxHome\b/.test(own), 'the server has no copy of the formula');
  });

  test('every reporting surface converts, and the new words are in both languages', () => {
    for (const f of ['js/views/home.js', 'js/views/reports.js', 'js/views/portfolio.js',
      'js/views/healthreport.js', 'js/views/weekly.js', 'js/views/register.js', 'js/views/intelligence.js'])
      assert.match(read(f), /fxHomeValue/, f + ' sums converted values');
    const i18n = read('js/i18n.js');
    for (const k of ['st_fx', 'st_fx_sub', 'st_fx_note', 'fx_left_out_one', 'fx_left_out_other',
      'sc_block_norate', 'sc_block_fx'])
      assert.equal((i18n.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2,
        k + ' must be defined exactly once per language');
  });

  test('no rate is ever fetched from outside — the admin owns the number', () => {
    const all = ['server/server.js', 'js/jurisdiction.js', 'js/views/settings.js'].map(read).join('\n');
    assert.ok(!/exchangerate|openexchange|fixer\.io|currencyapi|api\.frankfurter/i.test(all),
      'a headline that moves by itself is a number nobody can stand behind');
  });
});
