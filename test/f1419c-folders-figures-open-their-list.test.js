'use strict';
/* f1419c — THE CONTRACTS LANDING: A FIGURE'S NUMBER IS THE LIST ITS PRESS OPENS (fresh-eyes check, 3 Dec 2026).
   "In review" and "Ends within 90 days" counted the whole book while their press read regFolderLive (no ended, no
   contract outside a known folder), so the figure said 2 and the press opened 1. And "Need you" counts the Board's
   THINGS (owner's ruling) — where those sit on no contract its press opened nothing and its line read "On 0
   contracts"; now the press goes to the Board's Needs you, where they are listed.
   AT THE PARENT (1) and (2) fail. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');

const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function landing(contracts, needs){
  const win = buildWorld({ registerView: true, family: true }).win;
  win.state = { contracts, settings: {}, view: 'register' };
  win.getContract = id => win.state.contracts.find(x => x.id === id);
  win.todayISO = () => day(0);
  win.newLookOn = () => true;
  if (needs) win.counterNeedsByContract = () => needs;
  if (typeof win.familyIndexDirty === 'function') win.familyIndexDirty();
  const I = win.regFoldersInput();
  const host = win.document.createElement('div');
  host.innerHTML = win.regFolderRowsHtml(I.live, I.fids, I.ended, I.endIds, false);
  win.document.body.appendChild(host);
  const fig = k => host.querySelector(`[data-ctf-fig="${k}"]`);
  const press = k => { win.regState().only = null; fig(k).dispatchEvent(new win.MouseEvent('click', { bubbles: true })); const o = win.regState().only; return o ? o.ids.slice().sort() : []; };
  return { win, fig, press };
}
const inFolder = { id: 'MK-1', name: 'Fuel Supply', status: 'Under Review', counterparty: 'Ramco', folder: 'proc', expiry: day(40), metadata: {} };
const noFolder = { id: 'MK-2', name: 'Loose Lease', status: 'Under Review', counterparty: 'Delta', folder: 'nowhere', expiry: day(50), metadata: {} };
const signedIn = { id: 'MK-3', name: 'Office Lease', status: 'Signed', counterparty: 'Delta', folder: 'proc', expiry: day(30), metadata: {}, signatures: [{ party: 'us' }, { party: 'them' }] };
const signedOut = { id: 'MK-4', name: 'Yard Lease', status: 'Signed', counterparty: 'Delta', folder: 'nowhere', expiry: day(60), metadata: {}, signatures: [{ party: 'us' }, { party: 'them' }] };

test('(1) In review and Ends within 90 days open exactly the contracts they count', () => {
  const { fig, press } = landing([inFolder, noFolder, signedIn, signedOut]);
  for (const k of ['review', 'end']){
    const n = Number(fig(k).querySelector('b').textContent);
    const ids = press(k);
    assert.ok(n > 0, k + ' counts something');
    assert.equal(ids.length, n, k + ': the press opens the list the figure counted');
  }
});
test('(2) Need you with things on no contract: the press goes to the Board\'s Needs you, never an empty list', () => {
  const { win, fig, press } = landing([inFolder], { n: 2, byCid: new Map() });
  let went = null; win.ndOpenBoard = tab => { went = tab; return true; };
  assert.equal(fig('need').querySelector('b').textContent, '2', 'the things counted');
  assert.doesNotMatch(fig('need').textContent, /On 0 contracts/, 'never "On 0 contracts"');
  assert.deepEqual(press('need'), [], 'no empty list opened');
  assert.equal(went, 'all', 'the Board\'s Needs you');
});
test('(3) the words are in both books', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/i18n.js'), 'utf8');
  assert.equal((src.match(/\n    ctf_need_board: /g) || []).length, 2);
});
