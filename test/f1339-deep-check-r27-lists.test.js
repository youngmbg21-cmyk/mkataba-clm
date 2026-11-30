'use strict';
/* f1339 — DEEP CHECK ROUND 27 — Lists (found 30 Nov 2026; each check red on origin/main 9b23982f7).
   Run: node --test --test-reporter=spec test/f1339-deep-check-r27-lists.test.js

   R27-1 The Contracts list's "Ended" (the stage badge's Ended, the folder landing's "Ended & archived" shelf and its
         count, the Folders tab's number, and the contracts each folder row counts) read the agreement's OWN stored end
         date (c.expiry), never the deal as amended: a signed agreement whose signed amendment (or a recorded automatic
         renewal) carries it on was put on the Ended shelf and out of its folder — while the Parties page, the Dossier and
         every Amend door (contractExpired → effectiveExpiry) said it still runs. Fix: regLsEnded asks contractExpired,
         and every copy of the shelf's rule asks regLsEnded.
   R27-2 The Parties page's "two minutes" facts (GET /api/parties/brief, and the brief Jambo writes from them) counted
         an agreement live and "ending next" off its own stored end date, not as amended — the same fault on the server
         — and counted the amendments under it as agreements of their own, so "5 agreements" stood beside a row of 3.
         Fix: the server's one reading of the term as amended (effExpiryReader, through the reader's walls) and the
         agreements as the page counts them (a child folds into its agreement).
   R27-3 GET /api/contracts?q= matched a code-named deal's REAL name and counterparty for a reader outside its list:
         typing "Nandi" answered with the stand-in "Project Falcon", so whom a confidential deal is with could be found
         by guessing (a request that skips the page). Fix: for a reader outside its list a deal is searched by its code
         and number only (as the one search, hatiSearch, already does). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_A, FIXTURES } = require('./helpers');

const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function listWorld(contracts){
  const win = buildWorld({ registerView: true, family: true }).win;
  win.state = { contracts, settings: {}, view: 'register' };
  win.getContract = id => win.state.contracts.find(x => x.id === id);
  win.todayISO = () => day(0);
  win.newLookOn = () => true;
  if (typeof win.familyIndexDirty === 'function') win.familyIndexDirty();
  return win;
}
const amended = () => {
  const parent = { id: 'MK-1', name: 'Supply', status: 'Signed', counterparty: 'Juno', folder: 'proc', expiry: day(-20), metadata: {}, signatures: [{ party: 'us' }] };
  const kid = { id: 'MK-2', name: 'Amendment 1', parentId: 'MK-1', relation: 'amendment', status: 'Signed', counterparty: 'Juno', folder: 'proc',
    expiry: day(300), metadata: { expiryDate: day(300) } };
  return [parent, kid];
};

test('R27-1 a signed agreement carried on by its signed amendment is not on the Contracts list\'s Ended shelf', () => {
  const cs = amended(), win = listWorld(cs);
  assert.equal(win.contractExpired(cs[0]), false, 'control: as amended, the agreement still runs (Parties, Dossier, Amend)');
  assert.equal(win.regLsEnded(cs[0]), false, 'the list calls the amended agreement Ended (its own end date read, not the deal as amended)');
  assert.notEqual(win.regLsStandOf(cs[0]), 'ended', 'its badge says Ended');
});
test('R27-1 an agreement the server recorded as renewed automatically (no new date yet) is not Ended either', () => {
  const c = { id: 'MK-3', name: 'Lease', status: 'Signed', counterparty: 'Juno', folder: 'proc', expiry: day(-5), metadata: {}, autoRenewed: [{ from: day(-5) }] };
  const win = listWorld([c]);
  assert.equal(win.contractExpired(c), false, 'control: an unanswered automatic renewal has probably renewed (B15)');
  assert.equal(win.regLsEnded(c), false, 'the list puts the renewed agreement on the Ended shelf');
});
test('R27-1 every copy of the shelf\'s rule on the folder landing reads the one rule', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/views/register.js'), 'utf8');
  const raw = src.match(/c\.status *=== *'Signed' *&& *c\.expiry *&&[^\n]*c\.expiry\)\.slice\(0, *10\) *</g) || [];
  assert.equal(raw.length, 0, raw.length + ' copies of the shelf\'s rule read the stored end date by hand');
});

let h, W;
const REAL = 'Raw Milk Collection';
before(async () => {
  h = await startHatiWithMail();
  const parent = { ...fixtureContract('MK-P1', 'Packaging Supply', 'Kapa Packaging', FOLDER_A, 1000, 'Signed'), expiry: day(-30), signedAt: day(-400) };
  const kid = { ...fixtureContract('MK-P2', 'Packaging Supply — Amendment 1', 'Kapa Packaging', FOLDER_A, 0, 'Signed'),
    parentId: 'MK-P1', relation: 'amendment', expiry: day(200), metadata: { currency: 'KES', expiryDate: day(200) }, signedAt: day(-40) };
  W = await seedWorkspace(h, { contracts: FIXTURES.concat([parent, kid]), approvalRules: [] });
  const cn = await W.admin.raw('/api/contracts/MK-A2/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
  assert.equal(cn.status, 200, cn.text.slice(0, 200));
});
after(async () => { if (h) await h.stop(); });

test('R27-2 the party\'s facts read the agreement as amended, and count its amendments with it', async () => {
  const r = await W.admin.json('/api/parties/brief?name=' + encodeURIComponent('Kapa Packaging'));
  assert.ok(r && r.facts, JSON.stringify(r).slice(0, 200));
  assert.equal(r.facts.agreements, 1, 'the amendment is counted as an agreement of its own (the Parties row says 1)');
  assert.equal(r.facts.live, 1, 'the agreement its signed amendment carries on is counted as ended');
  assert.ok((r.facts.ends || []).some(e => e.day === day(200)), 'what ends next is not the amended end: ' + JSON.stringify(r.facts.ends));
});
test('R27-3 a reader outside a code-named deal cannot find it by its real name or counterparty', async () => {
  const byParty = await W.unrestricted.json('/api/contracts?q=nandi');
  assert.equal(byParty.total, 0, 'searching the counterparty answers with the confidential deal\'s stand-in: ' + JSON.stringify(byParty.rows.map(x => x.name)));
  const byName = await W.unrestricted.json('/api/contracts?q=' + encodeURIComponent('raw milk'));
  assert.equal(byName.total, 0, 'searching the real name answers with the stand-in');
  const byCode = await W.unrestricted.json('/api/contracts?q=falcon');
  assert.equal(byCode.total, 1, 'the code name still finds it');
  assert.ok(!JSON.stringify(byCode).includes(REAL), 'and the real name never leaves');
  const inside = await W.admin.json('/api/contracts?q=nandi');
  assert.equal(inside.total, 1, 'control: a reader on its list finds it by its counterparty');
});
