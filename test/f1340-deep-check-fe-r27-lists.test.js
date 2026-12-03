'use strict';
/* f1340 — DEEP CHECK ROUND 27, FRESH EYES (separate reviewer, 30 Nov 2026): Lists.
   FE27-1 · GET /api/agents/status's "has anything moved?" stamp, and GET /api/contracts/changed's `at`, were read over
            EVERY contract in the company: the stamp carried the company's whole contract count in clear words and moved
            when a contract in a stream the reader may not open (a private one included) was saved. Now both read only
            the reader's own streams (folderScopeFor), so the count is the reader's and an unseen save moves nothing.
   FE27-2 · Parties' "On paper" added a DECLINED agreement and one through which no money passes, while every other
            money line (regAggregate, the old look's cuMoneyWords) leaves both out. Now cunMoney asks the same.
   FE27-3 · The Contracts landing's "Need you" figure counted the live contracts in the folders, but its press opened the
            Needs you list over every unarchived contract (an ended one with a note for you included), so the list
            could be longer than the number on its door. Now the press hands the figure's own ids to regShowOnly, as
            "In review" and "Ends within 90 days" already do.
   FE27-4 · Every register export (the server's whole-register CSV, and the browser's three CSVs) wrote the paper's own
            end and value, while the list beside it shows the deal as it stands today (a signed amendment's end and
            value): the file said MK-A1 ends 2027 at 48M where the list said 2031 at 60M. Now each reads it as amended
            (server effExpiryReader through the reader's walls; browser effectiveExpiry and effectiveValueView).
   At the parent every claim fails. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, seedWorkspace, FOLDER_A, FOLDER_B, FIXTURES } = require('./helpers');
const ROOT = path.join(__dirname, '..');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fnSrc = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}', i) + 2); };

let h, W;
before(async () => {
  /* MK-A1 carries a SIGNED amendment that moves its end to 2031 and its value to 60M (FE27-4) */
  const AM = { id: 'MK-A1-AM', name: 'Refined Sugar Supply — Amendment 1', counterparty: 'Kabras Sugar', folder: FOLDER_A, parentId: 'MK-A1',
    relation: 'amendment', status: 'Signed', value: 60000000, valueSetHere: true, valueType: 'standard', expiry: '2031-12-31',
    metadata: { value: 60000000, currency: 'KES', expiryDate: '2031-12-31', effectiveDate: '2027-01-01' }, signedAt: '2027-01-01',
    comments: [], audit: [], signatures: [], obligations: [], rounds: [] };
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [], contracts: FIXTURES.concat([AM]) });
  const r = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { await h.stop(); });

test('FE27-1 · the "has anything moved" stamp is the reader\'s own: no company count, no unseen save', async () => {
  const boot = await W.restricted.json('/api/bootstrap');
  const s0 = await W.restricted.json('/api/agents/status');
  const parts = String(s0.stamp).split('|');
  assert.equal(Number(parts[1]), boot.count, 'the stamp\'s count is the contracts this reader may open, never the company\'s');
  const c0 = await W.restricted.json('/api/contracts/changed?since=2000-01-01');
  /* a colleague named on the private stream saves a contract the restricted reader cannot open */
  const c = await W.unrestricted.json('/api/contracts/MK-B2'); const v = c._v; delete c._v;
  c.notes = 'moved ' + Date.now();
  await new Promise(r => setTimeout(r, 1100));
  const p = await W.unrestricted.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: c, baseVersion: v } });
  assert.equal(p.status, 200, p.text);
  const s1 = await W.restricted.json('/api/agents/status');
  assert.equal(s1.stamp, s0.stamp, 'a save in a stream the reader may not open moves nothing on their page');
  assert.equal(s1.at, s0.at);
  const c1 = await W.restricted.json('/api/contracts/changed?since=2000-01-01');
  assert.equal(c1.at, c0.at, 'what-moved\'s stamp is read over the reader\'s streams too');
  /* and the one it names still sees it move */
  const u1 = await W.unrestricted.json('/api/agents/status');
  assert.ok(String(u1.at) >= String(s1.at));
});

test('FE27-2 · a party\'s "On paper" adds what every other money line adds: no declined deal, no deal without money', () => {
  const CU = strip(read('js/views/customers.js'));
  const box = { canViewValues: () => true, isMonetary: c => c.money !== false, fxCounted: c => ({ v: Number(c.value) || 0 }) };
  vm.createContext(box);
  vm.runInContext(fnSrc(CU, 'cunMoney') + '\nthis.m = cunMoney;', box);
  const v = { items: [
    { id: 'a', status: 'Signed', value: 10 },
    { id: 'b', status: 'Declined', value: 100 },
    { id: 'c', status: 'Under Review', value: 1000, money: false },
    { id: 'd', status: 'Under Review', value: 5, archived: true },
  ] };
  assert.equal(box.m(v), 10, 'only the live, monetary, unarchived agreement adds');
});

test('FE27-3 · the landing\'s "Need you" figure opens exactly the contracts it counts', () => {
  const REG = strip(read('js/views/register.js'));
  const at = REG.indexOf("addEventListener('click',e=>{ const f=e.target&&e.target.closest?e.target.closest('[data-ctf-fig]')");
  assert.ok(at > 0, 'the figures\' press');
  /* RE-POINTED (fresh-eyes check, 3 Dec 2026): the press reads the figures' own lists (regFolderFigLists) */
  const press = REG.slice(at, REG.indexOf('\n', REG.indexOf("ndOpenBoard('all'); }); }", at)));
  assert.doesNotMatch(press, /R\.view=k==='need'\?'needs'/, 'the press no longer opens the whole Needs you list');
  assert.match(press, /const F=regFolderFigLists\(regFoldersInput\(\)\); const L=k==='need'\?F\.need:/, 'it hands the figure\'s own ids to the one door a set has');
});

test('FE27-4 · the register export reads each contract as it stands today, as the list does', async () => {
  const csv = await W.admin.raw('/api/export/contracts.csv');
  assert.equal(csv.status, 200);
  const line = csv.text.split('\n').find(l => l.startsWith('"MK-A1",'));
  assert.ok(line, 'MK-A1 is exported');
  assert.match(line, /"2031-12-31"$/, 'its end as amended: ' + line);
  assert.match(line, /"60000000","KES"/, 'its value as amended: ' + line);
  const CORE = strip(read('js/core.js'));
  assert.match(CORE, /const csvMoneyCells = c => \{ if \(!canViewValues\(\)\) return \[\]; const v = \(typeof effectiveValueView === 'function'\)/, 'the browser\'s money cells read the value as amended');
  const SRC = strip(read('js/views/register.js')) + strip(read('js/app.js'));
  assert.equal((SRC.match(/c\.lastAction\|\|'',c\.expiry\|\|''\]/g) || []).length, 0, 'no browser export writes the paper\'s own end');
  assert.equal((SRC.match(/c\.lastAction\|\|'',csvEndCell\(c\)\]/g) || []).length, 3, 'all three write the end as amended');
});
