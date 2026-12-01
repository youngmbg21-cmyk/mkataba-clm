'use strict';
/* f1366 — ONE MEANING OF "LIVE", AND A CONTRACT THAT RENEWS ITSELF ROLLS ON (the in-house counsel test, 1 Dec 2026:
   "'Live contracts' includes unsigned drafts", "contracts that auto-renewed show as 'past end date'"; owner's pick
   "Signed only").
   (1) contractIsLive: signed (or executed) and not ended, not declined, not archived — one reading, read by the Board's
       figure and Home's slices
   (2) a contract that renews itself, its date passed with no notice served and no decision to let it lapse, is not
       "Expired" before the overnight run says so; one that was let lapse, or served notice, is
   (3) the overnight run rolls every contract the browser calls self-renewing (renewalType, autoRenew, autoRenewal)
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CORE = read('js/core.js');
const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

function readers(){
  const exp = CORE.match(/function contractExpired\(c\)\{[\s\S]*?\n\}/)[0];
  const live = CORE.match(/const contractIsLive = c => [\s\S]*?;\n/)[0];
  const win = { daysUntil: iso => Math.round((new Date(iso + 'T12:00:00') - new Date(day(0) + 'T12:00:00')) / 864e5), dateOnly: v => String(v || '').slice(0, 10) || null };
  const renews = c => { const m = (c && c.metadata) || {}; return m.renewalType === 'auto-renew' || m.autoRenew === true || m.autoRenewal === true; };
  return new Function('window', 'contractRenewsItself', 'negoExecuted', 'daysUntil', 'dateOnly', 'effectiveExpiry', exp + '\n' + live + '; return { contractExpired, contractIsLive };')(win, renews, () => false, win.daysUntil, win.dateOnly, undefined);
}

test('f1366 (1) live is signed and in force, one reading', () => {
  const { contractIsLive } = readers();
  assert.equal(contractIsLive({ status: 'Signed', expiry: day(30) }), true);
  for (const c of [{ status: 'Draft' }, { status: 'Under Review', expiry: day(30) }, { status: 'Declined' }, { status: 'Signed', archived: { at: 'x' } }, { status: 'Signed', expiry: day(-5) }])
    assert.equal(contractIsLive(c), false, JSON.stringify(c));
  assert.match(read('js/views/homeboard.js'), /live:    \{ n: inForce\.length, ids: inForce\.map\(c => c\.id\) \}/, 'the Board\'s figure reads it');
  assert.match(read('js/views/home.js'), /const live=cs\.filter\(c=>\(typeof contractIsLive==='function'\)\?contractIsLive\(c\)/, 'and Home\'s slices');
});

test('f1366 (2) a contract that renews itself is not "Expired" when its date passes, unless it was let go', () => {
  const { contractExpired } = readers();
  const base = over => Object.assign({ status: 'Signed', expiry: day(-3), metadata: {} }, over);
  assert.equal(contractExpired(base()), true, 'a fixed term ends');
  for (const m of [{ renewalType: 'auto-renew' }, { autoRenew: true }, { autoRenewal: true }])
    assert.equal(contractExpired(base({ metadata: m })), false, JSON.stringify(m) + ' renewed');
  assert.equal(contractExpired(base({ metadata: { autoRenew: true }, renewalDecision: { answer: 'lapse' } })), true, 'let lapse: it ended');
  assert.equal(contractExpired(base({ metadata: { autoRenew: true }, notice: { servedOn: day(-60) } })), true, 'notice served: it ended');
});

test('f1366 (3) the overnight run rolls every contract the browser calls self-renewing', () => {
  const srv = read('server/server.js');
  assert.match(srv, /contracts WHERE status='Signed' AND parent_id IS NULL AND json LIKE '%auto%'/);
  assert.match(srv, /if \(!\(m\.renewalType === 'auto-renew' \|\| m\.autoRenew === true \|\| m\.autoRenewal === true\)\) continue;/);
});
