/* DEEP CHECK ROUND 2, FRESH EYES — R2-8 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/f1287-deep-check-fe-r2-private-money-browser.test.js
   FRESH EYES — "a private stream's money is added to no total for anyone".
   Three browser sums add money through fxHome + fxIsPay and never ask fxPrivate,
   so a named person's party "On paper" figure (cunMoney), the party panel's
   share of signed value (cunPanelHtml's signedVal) and the Folders tiles' value
   (regFolderRead) count a private contract's money. Proved by running each
   function's own source text against js/jurisdiction.js. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnText = (file, name) => { const s = src(file); const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' found');
  let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
JX.fxSetPrivateReader(() => ({ sales: { on: true, ids: ['u1'] } }));
const priv = { id: 'MK-B1', folder: 'sales', status: 'Signed', value: 85000000, metadata: { currency: JX.fxHomeCode ? JX.fxHomeCode() : 'KES' } };
const open = { id: 'MK-A1', folder: 'proc', status: 'Signed', value: 1000, metadata: { currency: priv.metadata.currency } };

test('control: the one reading for a figure that adds leaves the private contract out', () => {
  assert.equal(JX.fxCounted(priv).v, 0);
});
test('cunMoney (Parties list, "On paper") adds the private contract', () => {
  const ctx = vm.createContext({ ...JX, canViewValues: () => true });
  vm.runInContext(fnText('js/views/customers.js', 'cunMoney'), ctx);
  const v = vm.runInContext('cunMoney', ctx)({ items: [priv, open] });
  assert.equal(v, 1000, `cunMoney counted ${v}: the private contract's 85,000,000 was added`);
});
test('regFolderRead (the Folders tiles) adds the private contract', () => {
  const ctx = vm.createContext({ ...JX, canViewValues: () => true, needsYouOf: () => [], negoExecuted: c => c.status === 'Signed' });
  /* the book's numbers are js/bookcount.js's, on every page (2 Dec 2026) */ vm.runInContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'js/bookcount.js'), 'utf8'), ctx);
  vm.runInContext(fnText('js/views/register.js', 'regFolderFig') + '\n' + fnText('js/views/register.js', 'regFolderRead'), ctx);
  const r = vm.runInContext('regFolderRead', ctx)([priv, open]);
  assert.equal(r.val, 1000, `regFolderRead counted ${r.val}: the private contract's money was added`);
});
test('the private stream\'s OWN tile shows its own total to the people it names (owner, 29 Nov 2026)', () => {
  const ctx = vm.createContext({ ...JX, canViewValues: () => true, needsYouOf: () => [], negoExecuted: c => c.status === 'Signed' });
  /* the book's numbers are js/bookcount.js's, on every page (2 Dec 2026) */ vm.runInContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'js/bookcount.js'), 'utf8'), ctx);
  vm.runInContext(fnText('js/views/register.js', 'regFolderFig') + '\n' + fnText('js/views/register.js', 'regFolderRead'), ctx);
  const r = vm.runInContext('regFolderRead', ctx)([priv]);
  assert.equal(r.val, 85000000, 'the stream\'s own tile counts its own money');
});
test('the party panel\'s signed share reads the one figure that adds (fxCounted), never fxHome alone', () => {
  const s = src('js/views/customers.js');
  const line = s.split('\n').find(l => /const signedVal = /.test(l)) || '';
  assert.match(line, /fxCounted\(c\)/);
  assert.doesNotMatch(line, /fxHome\(c\)/);
});
