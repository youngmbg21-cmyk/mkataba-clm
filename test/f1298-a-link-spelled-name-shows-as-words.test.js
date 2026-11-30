'use strict';
/* f1298 — A NAME THAT CAME FROM A WEB LINK IS SHOWN AS WORDS, AND STORED AS IT CAME (owner, 29 Nov 2026: "Yes, show
   them cleaned"). Contracts filed before fileTitleOf existed carry "Supply%20Agreement". Every contract arriving in the
   page passes through api(), which shows the name decoded and keeps the stored spelling as `_nameStored`; persist()
   puts that spelling back unless the person renamed it, so showing a name never rewrites it. Fails on the parent:
   contractNameShow does not exist there. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');

function stage(reply){
  const win = {};
  const ctx = { window: win, console, fetch: async () => ({ ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(reply)) }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/api.js'), 'utf8'), ctx, { filename: 'js/api.js' });
  return win;
}

test('f1298 (1) a list page arrives with its names shown as words, the stored spelling kept beside', async () => {
  const W = stage({ total: 2, rows: [{ id: 'MK-1', name: '17.04.01%20BPS%20Supply' }, { id: 'MK-2', name: '50% Rebate' }] });
  const pg = await W.api('contracts?limit=200&offset=0');
  assert.equal(pg.rows[0].name, '17.04.01 BPS Supply');
  assert.equal(pg.rows[0]._nameStored, '17.04.01%20BPS%20Supply');
  assert.equal(pg.rows[1].name, '50% Rebate', 'a lone % that does not decode is kept as it came');
  assert.equal(pg.rows[1]._nameStored, undefined);
});

test('f1298 (2) one whole record arrives the same way; another route is left alone', async () => {
  const W = stage({ id: 'MK-1', name: 'Lease%20Agreement' });
  assert.equal((await W.api('contracts/MK-1')).name, 'Lease Agreement');
  const W2 = stage({ name: 'Lease%20Agreement' });
  assert.equal((await W2.api('contracts/MK-1/shares')).name, 'Lease%20Agreement', 'only contract records are read as names');
});

test('f1298 (3) the save puts the stored spelling back — unless the person renamed it — and the transport field never travels', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/core.js'), 'utf8');
  const a = src.indexOf('function persist('); const b = src.indexOf("api('contracts/'+c.id,'PUT'", a);
  const region = src.slice(a, b);
  const at = region.indexOf("typeof payload._nameStored==='string'");
  assert.ok(at > 0, 'the save reads the stored spelling');
  assert.match(region, /if\(payload\.name===decode\(payload\._nameStored\)\) payload\.name=payload\._nameStored;/);
  assert.match(region, /delete payload\._nameStored;/);
  /* the rule itself, run: unchanged → stored spelling; renamed → the new name */
  const W = stage({});
  const decode = W.contractNameDecoded;
  const out = p => { const q = { ...p }; if (q.name === decode(q._nameStored)) q.name = q._nameStored; delete q._nameStored; return q; };
  assert.deepEqual(out({ name: 'Lease Agreement', _nameStored: 'Lease%20Agreement' }), { name: 'Lease%20Agreement' });
  assert.deepEqual(out({ name: 'Office lease 2027', _nameStored: 'Lease%20Agreement' }), { name: 'Office lease 2027' });
});
