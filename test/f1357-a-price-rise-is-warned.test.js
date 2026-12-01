/* f1357 — A PRICE RISE IS WARNED BEFORE IT TAKES EFFECT (owner, 1 Dec 2026: "Build the Legora + Stripe way" — the
   drawing "Two gaps, drawn", gap 1).
   (1) the reading: read off the paper, the day worked out from the contract's own dates, never guessed;
   (2) it becomes a duty PROPOSAL (nothing written by reading), kept as a price duty when added;
   (3) Needs you: its own chip, its badge, the paper's words marked, its acts; 60 days ahead; the panel's card;
   (4) who must not: a Viewer cannot Accept; the server reminds only the duty's person, 60 days ahead. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const P = require('../js/pricerise.js');
const doc = (text, extra) => Object.assign({ status: 'Signed', effectiveDate: '2025-02-01', obligations: [], upload: { extractedText: text } }, extra || {});
const CPI = '7. PRICE\n7.2 The Monthly Fee shall be adjusted annually on 1 January in line with the Kenya Consumer Price Index.\n7.3 Either party may object in writing no later than thirty (30) days before the adjustment takes effect.';
const PCT = '5.4 Prices shall increase by five per cent (5%) on each anniversary of the Effective Date.';

describe('f1357 (1) the reading, off the paper', () => {
  test('an index rise on a named day, with its notice to object', () => {
    const r = P.priceRiseRead(doc(CPI), '2026-12-01');
    assert.equal(r.kind, 'index'); assert.equal(r.sec, '7.2');
    assert.equal(r.effective, '2027-01-01'); assert.equal(r.noticeDays, 30); assert.equal(r.objectBy, '2026-12-02');
    assert.equal(r.mark, 'adjusted annually on 1 January');
    assert.ok(!/^7\.2/.test(r.quote), 'the § is said once, beside the words');
  });
  test('a fixed per cent on the anniversary of the contract\'s own start', () => {
    const r = P.priceRiseRead(doc(PCT), '2026-12-01');
    assert.equal(r.kind, 'pct'); assert.equal(r.pct, 5); assert.equal(r.effective, '2027-02-01'); assert.equal(r.objectBy, null);
    assert.equal(r.mark, 'increase by five per cent (5%)');
  });
  test('never guessed: no start date, no day; a fixed price, no rise', () => {
    const r = P.priceRiseRead(doc(PCT, { effectiveDate: null }), '2026-12-01');
    assert.equal(r.effective, null, 'the day is not invented');
    assert.equal(P.priceRiseRead(doc('The fees shall remain fixed for the term.'), '2026-12-01'), null);
    assert.equal(P.priceRiseRead(doc('The Supplier shall increase its staffing by 5% each year.'), '2026-12-01'), null, 'not about money');
  });
});

describe('f1357 (2) a duty proposal, nothing written by reading', () => {
  test('proposed with its day, its last day to object as due, and its price', () => {
    const c = doc(CPI), before = JSON.stringify(c);
    const [x] = P.priceRiseProposals(c, '2026-12-01');
    assert.equal(x.origin, 'price'); assert.equal(x.due, '2026-12-02'); assert.equal(x.clause, '7.2'); assert.equal(x.recurring, 'yearly');
    assert.equal(x.price.effective, '2027-01-01');
    assert.equal(JSON.stringify(c), before, 'reading wrote nothing');
  });
  test('no day on the paper, no proposal; one already standing, none again', () => {
    assert.deepEqual(P.priceRiseProposals(doc(PCT, { effectiveDate: null }), '2026-12-01'), []);
    const c = doc(CPI, { obligations: [{ origin: 'price', price: { effective: '2027-01-01' } }] });
    assert.deepEqual(P.priceRiseProposals(c, '2026-12-01'), []);
  });
  test('the Duties page asks it beside Jambo\'s and the template\'s; added, it stays a price duty', () => {
    assert.match(strip(R('js/triage.js')), /function triageHeldObligations[\s\S]*priceRiseProposals\(c,/);
    assert.match(strip(R('js/obligations.js')), /if\(x\.origin === 'price' && x\.price\)\{ rec\.origin = 'price'; rec\.price = Object\.assign\(\{\}, x\.price\); \}/);
  });
  test('a yearly duty keeps its lead: next year\'s day and its rise move together', () => {
    const o = { origin: 'price', due: '2026-12-02', price: { kind: 'index', effective: '2027-01-01', objectBy: '2026-12-02' } };
    const D = P.priceDutyOf(o, '2026-12-01');
    assert.equal(D.effective, '2027-01-01'); assert.equal(D.days, 1); assert.equal(D.effDays, 31);
    assert.equal(P.priceDutyOf({ origin: 'jambo' }, '2026-12-01'), null);
  });
});

describe('f1357 (3) Needs you, as drawn', () => {
  const CN = strip(R('js/views/counter.js'));
  test('its own chip, counted with the rest; 60 days ahead in the bell\'s reading', () => {
    assert.match(CN, /tab\('all', W\.all\)\}\$\{tab\('late', W\.late\)\}\$\{tab\('price', W\.price\)\}/);
    assert.match(CN, /if \(_nd\.tab === 'price'\) return B\.jambo\.concat\(B\.you\)\.filter\(ndIsPrice\);/);
    assert.match(strip(R('js/app.js')), /openObligations\(window\.PRICE_WARN_DAYS\)\|\|\[\]\)\.filter\(o=>o&&o\.origin==='price'&&o\.days!=null&&o\.days>7\)/);
    assert.equal(P.PRICE_WARN_DAYS, 60);
  });
  test('the row: the badge, the marked words, Check the price · Accept', () => {
    assert.match(CN, /PR \? ndPriceActsHtml\(r\) :/);
    assert.match(CN, /prB \? `<span class="nd-c nd-c-st"><span class="nd-st \$\{prB\.cls\}">/);
    const c = { window: null }; c.window = c; vm.createContext(c);
    vm.runInContext("const _cnE = s => String(s);\n" + (CN.match(/function ndPriceQuoteHtml\(X\)\{[\s\S]*?\n\}/) || [''])[0], c);
    const h = c.ndPriceQuoteHtml({ o: { clause: '7.2', quote: 'The Monthly Fee shall be adjusted annually on 1 January.' }, P: { mark: 'adjusted annually on 1 January' } });
    assert.match(h, /<b class="cn2-sec">§7\.2<\/b>/); assert.match(h, /<mark class="nd-pr-mark">adjusted annually on 1 January<\/mark>/);
  });
  test('the panel beside the Board reads the chosen row: badge, words, timeline, acts', () => {
    assert.match(strip(R('js/views/homeboard.js')), /function hbBoardHelloHtml[\s\S]*ndPricePanelHtml\(\)/);
    const f = (CN.match(/function ndPricePanelHtml\(\)\{[\s\S]*?\n\}/) || [''])[0];
    for (const k of ['nd_pr_found', 'nd_pr_confirmed', 'nd_pr_last', 'nd_pr_takes', 'data-nd-pr-check', 'data-nd-pr-accept']) assert.ok(f.includes(k), k);
  });
  test('every word in both books', () => {
    const I = require('../js/i18n.js');
    const books = I.I18N || I.I18N_BOOKS || null;
    const src = R('js/i18n.js');
    for (const k of ['nd_tab_price', 'nd_pr_object', 'nd_pr_in_one', 'nd_pr_in_other', 'nd_pr_taken', 'nd_pr_check', 'nd_pr_accept', 'nd_pr_found', 'nd_pr_confirmed', 'nd_pr_last', 'nd_pr_takes', 'pr_desc_pct', 'pr_desc_index', 'dts_from_price', 'mail_ob_price_subject', 'mail_ob_price_line'])
      assert.equal((src.match(new RegExp('\\n\\s+' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
    void books;
  });
});

describe('f1357 (4) who must not', () => {
  test('a Viewer cannot Accept: ndPriceGo asks mayActOn first and writes nothing', () => {
    const CN = strip(R('js/views/counter.js'));
    const c = { window: null, toasts: [], done: 0 }; c.window = c; vm.createContext(c);
    vm.runInContext(`const _cnT = k => k; const toast = (m) => { window.toasts.push(m); };
      const mayActOn = () => false; const toggleObligationById = () => { window.done++; }; const ndBoardRepaint = () => {};
      const ndRead = () => ({ jambo: [], you: [{ key: 'k1', al: { kind: 'obligation', id: 'c1', obId: 'o1' } }] });
      const ndPriceOf = r => r ? { c: { id: 'c1' }, o: { id: 'o1' }, P: {} } : null;\n` + (CN.match(/function ndPriceGo\(key, act\)\{[\s\S]*?\n\}/) || [''])[0], c);
    assert.equal(c.ndPriceGo('k1', 'accept'), false);
    assert.equal(c.done, 0, 'nothing marked done');
    assert.deepEqual(c.toasts, ['viewer_reads_only']);
  });
  test('the server reminds the duty\'s own person, once, 60 days ahead (a Viewer is never a duty\'s person: obligationRecipient)', () => {
    const S = strip(R('server/server.js'));
    assert.match(S, /const \{ PRICE_WARN_DAYS \} = require\('\.\.\/js\/pricerise\.js'\);/);
    assert.match(S, /if \(o\.origin === 'price' && od === PRICE_WARN_DAYS\) fireTo\(`\$\{c\.id\}:ob:\$\{okey\}:price`, \[who\.email\], oMail\('price'\)/);
  });
});
