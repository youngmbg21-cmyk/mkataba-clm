'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   f1337 — DEEP CHECK ROUND 25, FRESH EYES (a separate reviewer, 30 Nov 2026):
   Home, the Board and Needs you.
   (1) R25-11 — with a side lens on (suppliers / customers) the Board's figure
       trend compared the lens's figure today with the WHOLE book's months
       before: "Live contracts 1, 4 in May, −3" where the lens held 1 all along.
       The line reads the same contracts the figure counts.
   (2) R25-12 — with a side lens on, "Duties overdue" counted the lens's late
       duties but its door opened every late duty in the book; the door now
       hands the page the lens's contracts (the page's own `only` chip) on Late.
   (3) R25-13 — "the largest" (fxRankValue / fxRankDesc: Explorer, the
       register's ranking, Jambo's comparisons) ranked an agreement by its own
       value, not as amended, and ranked the amendment that carries the new
       value as a second contract: the order disagreed with the Board's sums
       (fxCounted).
   AT THE PARENT (origin/main c70071d88) every test here FAILS.
   No test depends on the day it runs: every date is built from today.
   ═══════════════════════════════════════════════════════════════════════════ */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

function world(contracts, settings = {}){
  const w = buildWorld({ intelView: true, family: true }).win;
  w.state = { contracts, settings, view: 'dashboard' };
  w.FOLDERS = { f1: { id: 'f1', name: 'Sales' } };
  w.currentUser = () => ({ id: 'u_f1337', name: 'Maria Lind', role: 'admin' });
  w.eval(read('js/views/homeboard.js'));
  return w;
}
const mk = (id, o = {}) => Object.assign({ id, name: 'Agreement ' + id, counterparty: 'Party ' + id, status: 'Signed', value: 1000000, folder: 'f1', fields: {},
  metadata: { startDate: ago(400) }, createdAt: ago(400) + 'T09:00:00Z', comments: [], audit: [], signatures: [] }, o);
const side = (id, cat, o = {}) => mk(id, Object.assign({ metadata: { category: cat, startDate: ago(400) } }, o));

describe('f1337 (1) R25-11: the trend reads the lens the figure counts', () => {
  test('1a suppliers only: one supplier all year, so the line is flat at 1', () => {
    const w = world([side('S', 'supplier'), side('C1', 'customer'), side('C2', 'customer'), side('C3', 'customer')]);
    w.eval('hbS().lens = "suppliers"');
    const d = w.hbBookData('suppliers');
    assert.equal(d.figs.live.n, 1);
    const h = w.hbFigSeries('live', d);
    assert.ok(h.length >= 2);
    assert.deepEqual([...new Set(h.map(p => p.v))], [1], 'every month counts the one supplier, never the whole book');
  });
  test('1b the whole book keeps its own line', () => {
    const w = world([side('S', 'supplier'), side('C1', 'customer')]);
    const h = w.hbFigSeries('live', w.hbBookData('all'));
    assert.deepEqual([...new Set(h.map(p => p.v))], [2]);
  });
});

describe('f1337 (2) R25-12: Duties overdue under a lens lands on the lens\'s late duties', () => {
  test('2a the door hands over the lens\'s contracts, on Late', () => {
    const cs = [side('S', 'supplier', { obligations: [{ id: 'o1', title: 'Pay', due: ago(5), status: 'open' }] }),
      side('C', 'customer', { obligations: [{ id: 'o2', title: 'Ship', due: ago(5), status: 'open' }] })];
    const w = world(cs);
    w.eval('hbS().lens = "suppliers"');
    assert.equal(w.hbBookData('suppliers').figs.overdue.n, 1);
    let patch = null;
    w.eval('obwGoFiltered = function(p){ window.__patch = p; }');
    assert.equal(w.hbFigDoor('f:overdue'), true);
    patch = w.__patch;
    assert.equal(patch.state, 'overdue');
    assert.ok(patch.only && Array.isArray(patch.only.keys), 'a set is handed over');
    assert.deepEqual([...patch.only.keys], ['S::o1'], 'only the supplier\'s duties, never the customer\'s');
  });
  test('2b the whole book keeps the plain Late landing', () => {
    const w = world([side('S', 'supplier', { obligations: [{ id: 'o1', title: 'Pay', due: ago(5), status: 'open' }] })]);
    w.eval('obwGoFiltered = function(p){ window.__patch = p; }');
    w.hbFigDoor('f:overdue');
    assert.deepEqual(JSON.parse(JSON.stringify(w.__patch)), { state: 'overdue' });
  });
});

describe('f1337 (3) R25-13: the largest ranks by the value as amended, each agreement once', () => {
  test('3a a signed amendment that sets the value ranks its agreement at that value, and is not ranked again', () => {
    const cs = [mk('A', { value: 1000000 }), mk('A-1', { parentId: 'A', relation: 'amendment', value: 5000000, valueSetHere: true, signedAt: ago(10) }), mk('B', { value: 3000000 })];
    const w = world(cs);
    assert.equal(w.fxRankValue(cs[0]), w.fxCounted(cs[0]).v, 'the rank is the Board\'s own counted value');
    assert.equal(w.fxRankValue(cs[1]), null, 'the amendment carrying the value is not a second contract');
    assert.deepEqual(cs.slice().sort(w.fxRankDesc).map(c => c.id), ['A', 'B', 'A-1']);
  });
  test('3b no amendment: the rank is the contract\'s own value, as before', () => {
    const w = world([mk('X', { value: 2000000 })]);
    assert.equal(w.fxRankValue(w.state.contracts[0]), w.fxCounted(w.state.contracts[0]).v);
  });
});
