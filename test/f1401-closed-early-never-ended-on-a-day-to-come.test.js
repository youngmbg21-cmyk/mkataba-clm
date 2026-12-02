/* f1401 — CLOSED EARLY IS NOT "ENDED <A DAY STILL TO COME>" (found on the way, 2 Dec 2026, photographing the Contracts
   landing for the streams-with-layers drawings)
   ============================================================================
   A contract closed (Declined) or put away (archived) before its end day sits on the Ended shelf (regLsEnded). The
   list's Ends column and the shelf row's "latest" then printed its PLANNED end day as past: "Packaging Materials
   ended 28 Feb 2027" — on 2 Dec 2026. Now a shelf contract whose day has not come says how it left ("closed", "put
   away"), and the shelf row names the last that truly ended, else the one closed early, with no day.
   AT THE PARENT (d14e4e4) the first two checks fail: "ended" is printed with the future day.
   Run: node --test test/f1401-closed-early-never-ended-on-a-day-to-come.test.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');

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
const text = h => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const closed = { id: 'MK-7', name: 'Packaging Materials', status: 'Declined', counterparty: 'Ramco', folder: 'proc', expiry: day(90), metadata: {} };
const shelved = { id: 'MK-8', name: 'Old Lease', status: 'Signed', archived: true, counterparty: 'Delta', folder: 'proc', expiry: day(200), metadata: {} };
const ended = { id: 'MK-9', name: 'Office Lease', status: 'Signed', counterparty: 'Delta', folder: 'proc', expiry: day(-30), metadata: {}, signatures: [{ party: 'us' }] };

test('the Ends column says "closed" for a contract closed before its end day — no day still to come', () => {
  const win = listWorld([closed]);
  const t = text(win.regLsEndsHtml(closed));
  assert.doesNotMatch(t, /ended/i, t);
  assert.equal(t, 'closed');
});
test('the Ends column says "put away" for one archived before its end day', () => {
  const win = listWorld([shelved]);
  assert.equal(text(win.regLsEndsHtml(shelved)), 'put away');
});
test('control: a contract whose end day has passed still says "ended <day>"', () => {
  const win = listWorld([ended]);
  assert.match(text(win.regLsEndsHtml(ended)), /^ended /);
});
test('the shelf row names the last that truly ended, never a closed one with a future day', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/views/register.js'), 'utf8');
  const i = src.indexOf('function regFolderRowsHtml('), body = src.slice(i, src.indexOf('\nfunction ', i + 10));
  assert.match(body, /filter\(x=>x\.e&&!\(regLsDaysTo\(x\.e\)>0\)\)/, 'the latest ended is chosen only among days that have passed');
  assert.match(body, /regLsShelfWord\(shut\)\+'_next'/, 'with none truly ended, the closed one is said as closed');
});
