/* RULE 2 (PERMISSIONS) — THE OWNER'S TWO RULINGS, 8 Dec 2026.
   The two findings the Rule 2 work left "Blocked – needs owner", as the owner decided them:
     R1  EVERY CONTRACT SPREADSHEET ASKS "TAKE A COPY" (owner: "Make the whole-list download ask for the 'take a copy'
         permission, the same as every other way of taking a copy. Fix it on the server, not only on the screen."):
         GET /api/export/contracts.csv asks it, and every spreadsheet the page builds (the list, a picked set, the
         Explorer's list, Discover's results, Reports, a chart's numbers, Import's review sheet) asks the server first
         (POST /api/export/check) and is grey, with the reason, for whoever lacks it.
     R2  MONEY WRITTEN INSIDE A CONTRACT'S OWN TEXT STAYS (owner: "Leave it as it is. People without 'see money' can
         still read the full contract, amounts included, because hiding words would change what the contract says.
         Keep hiding money everywhere else"): pinned here, so neither half moves without someone noticing.
   Each asked of every role: signed out, a Viewer, an Editor without the grant, an Editor with it, an Admin.
   R1's tests were run red against the unchanged server and page first (the file answered a Viewer 200; the check
   door did not exist; no export asked anything); R2 changes nothing, so its tests describe today and fail the day
   either half is changed. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* a function's whole body, comments left in (the regions are pinned, not the wording around them) */
const fnOf = (src, name) => { let i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' is missing');
  if (src.slice(i - 6, i) === 'async ') i -= 6;
  let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return ''; };

/* the five people: signed out, a Viewer, an Editor without the grant, an Editor with it, an Admin */
async function people(h, W, grant) {
  const mk = async (name, email, role) => {
    const u = (await W.admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } })).user;
    const c = h.client(email);
    await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
    await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    return { c, u };
  };
  const viewer = await mk('Vic Viewer', 'vic@example.co.ke', 'viewer');
  const granted = await mk('Pat Granted', 'pat@example.co.ke', 'legal');
  assert.equal((await W.admin.raw('/api/users/' + granted.u.id, { method: 'PATCH', body: grant })).status, 200);
  return { out: h.client('nobody'), viewer: viewer.c, viewerId: viewer.u.id, editor: W.unrestricted, granted: granted.c, admin: W.admin };
}

/* ================================================================ R1 — the server */
describe('R1 — every contract spreadsheet asks "take a copy", on the server', () => {
  let h, W, P;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W, { takeCopy: true }); });
  after(async () => { await h.stop(); });

  test('the whole-list file: signed out 401, Viewer 403, Editor without the grant 403, Editor with it 200, Admin 200', async () => {
    const at = c => c.raw('/api/export/contracts.csv');
    assert.equal((await at(P.out)).status, 401);
    const v = await at(P.viewer);
    assert.equal(v.status, 403, 'a Viewer without the grant downloads every contract they see');
    assert.match(String((v.json || {}).error || ''), /Ask an admin to allow it/, 'the refusal says who lifts it, as the one-file copy says');
    assert.equal((await at(P.editor)).status, 403, 'an Editor without the grant downloads every contract they see');
    const g = await at(P.granted);
    assert.equal(g.status, 200);
    assert.match(g.text, /^"ID","Name"/, 'the granted Editor gets the spreadsheet itself');
    const a = await at(P.admin);
    assert.equal(a.status, 200);
    assert.match(a.text, /MK-A1/);
  });

  test('the one-file copy and the whole-list file ask the same grant and say the same words', async () => {
    for (const c of [P.viewer, P.editor]) {
      const one = await c.raw('/api/me/copy'), list = await c.raw('/api/export/contracts.csv');
      assert.equal(one.status, 403); assert.equal(list.status, 403);
      assert.equal((list.json || {}).error, (one.json || {}).error);
    }
    for (const c of [P.granted, P.admin]) {
      assert.equal((await c.raw('/api/me/copy')).status, 200);
      assert.equal((await c.raw('/api/export/contracts.csv')).status, 200);
    }
  });

  test('the door every page-built spreadsheet walks through: signed out 401, Viewer 403, Editor without 403, Editor with 200, Admin 200', async () => {
    const ask = (c, kind) => c.raw('/api/export/check', { method: 'POST', body: { kind } });
    for (const kind of ['list', 'picked', 'explorer', 'discover', 'reports', 'chart', 'import']) {
      assert.equal((await ask(P.out, kind)).status, 401, kind);
      assert.equal((await ask(P.viewer, kind)).status, 403, kind + ': a Viewer');
      assert.equal((await ask(P.editor, kind)).status, 403, kind + ': an Editor without the grant');
      assert.equal((await ask(P.granted, kind)).status, 200, kind + ': an Editor with the grant');
      assert.equal((await ask(P.admin, kind)).status, 200, kind + ': an Admin');
    }
    assert.equal((await ask(P.admin, 'everything')).status, 400, 'a kind it does not know is refused, never guessed');
  });

  test('a Viewer an admin gives the grant may take the copy; taking it away shuts both doors again', async () => {
    assert.equal((await W.admin.raw('/api/users/' + P.viewerId, { method: 'PATCH', body: { takeCopy: true } })).status, 200);
    assert.equal((await P.viewer.raw('/api/export/contracts.csv')).status, 200);
    assert.equal((await P.viewer.raw('/api/export/check', { method: 'POST', body: { kind: 'list' } })).status, 200);
    assert.equal((await W.admin.raw('/api/users/' + P.viewerId, { method: 'PATCH', body: { takeCopy: false } })).status, 200);
    assert.equal((await P.viewer.raw('/api/export/contracts.csv')).status, 403);
    assert.equal((await P.viewer.raw('/api/export/check', { method: 'POST', body: { kind: 'list' } })).status, 403);
  });

  test('nobody grants it to themself: an Editor asking for it on their own record is refused, and still cannot download', async () => {
    const id = W.users.unrestricted.id;
    const r = await P.editor.raw('/api/users/' + id, { method: 'PATCH', body: { takeCopy: true } });
    assert.notEqual(r.status, 200, 'an Editor gave themself the grant');
    assert.equal((await P.editor.raw('/api/export/contracts.csv')).status, 403);
  });
});

/* ================================================================ R1 — the page */
describe('R1 — the page: the reason, the server\'s yes, and a grey button for whoever lacks the grant', () => {
  const CORE = read('js/core.js');
  /* a one-statement reading: up to the first `;` that closes the line (mayTakeCopy runs over two lines) */
  const line = name => { const i = CORE.indexOf('const ' + name + ' = '); assert.ok(i >= 0, name + ' is missing'); let e = CORE.indexOf(';\n', i);
    while (e > 0) { const t = CORE.slice(i, e + 1); if ((t.match(/\{/g) || []).length === (t.match(/\}/g) || []).length) return t; e = CORE.indexOf(';\n', e + 1); } return ''; };
  /* the browser's own readings, run as each role */
  const mkAsk = (user, server) => {
    const calls = [], toasts = [];
    const f = new Function('currentUser', 'API_MODE', 'api', 'toast', 'i18t',
      [line('mayTakeCopy'), line('copyTakeMay'), line('copyTakeWhy'), fnOf(CORE, 'copyTakeAsk')].join('\n')
        + '; return { copyTakeAsk, copyTakeMay, copyTakeWhy };')(
      () => user, () => true,
      (p, m, b) => { calls.push([p, m, b]); return server ? server(p, m, b) : Promise.resolve({ ok: true }); },
      (m, k) => toasts.push([m, k]), k => k);
    return { ...f, calls, toasts };
  };

  test('signed out, a Viewer and an Editor without the grant are refused on the page with the reason, and nothing is asked', async () => {
    for (const u of [null, { role: 'viewer' }, { role: 'legal' }, { role: 'legal', takeCopy: false }]) {
      const A = mkAsk(u);
      assert.equal(A.copyTakeMay(), false, JSON.stringify(u));
      assert.equal(A.copyTakeWhy(), 'st_copy_ask_sub', 'the reason is the one-file copy\'s own words');
      assert.equal(await A.copyTakeAsk('list'), false);
      assert.deepEqual(A.calls, [], 'the page asked the server for someone it already knows lacks the grant');
      assert.deepEqual(A.toasts, [['st_copy_ask_sub', 'warn']], 'the refusal is said, never silent');
    }
  });

  test('an Editor with the grant and an Admin are asked of the server, and download only on its yes', async () => {
    for (const u of [{ role: 'legal', takeCopy: true }, { role: 'admin' }]) {
      const A = mkAsk(u);
      assert.equal(await A.copyTakeAsk('picked'), true);
      assert.deepEqual(A.calls, [['export/check', 'POST', { kind: 'picked' }]]);
      /* the server is the wall: a grant taken away since the page loaded is refused there, and said */
      const B = mkAsk(u, () => Promise.reject(new Error('Your admin decides who may download a copy of their data. Ask an admin to allow it.')));
      assert.equal(await B.copyTakeAsk('list'), false);
      assert.match(B.toasts[0][0], /Ask an admin/); assert.equal(B.toasts[0][1], 'warn');
    }
  });

  /* every place a contract spreadsheet starts: the function that writes it asks first, before any file is made */
  const DOORS = [
    ['js/views/register.js', 'regExportCsv', "copyTakeAsk('list')", 'new Blob'],
    ['js/views/register.js', 'folderExportSelectedCsv', "copyTakeAsk('picked')", 'new Blob'],
    ['js/app.js', 'exportWorkingSetCsv', "copyTakeAsk('list')", 'new Blob'],
    ['js/views/intelligence.js', 'igExportList', "copyTakeAsk('explorer')", 'new Blob'],
    ['js/views/askcolumn.js', 'askColXlsx', "copyTakeAsk('discover')", 'xlBook('],
    ['js/views/reports.js', 'exportReportsCsv', "copyTakeAsk('reports')", 'downloadFile('],
    ['js/views/migration.js', 'migExportSheet', "copyTakeAsk('import')", 'downloadFile('],
  ];
  for (const [file, fn, ask, makes] of DOORS) {
    test(`${fn} asks "take a copy" of the server before it makes the file`, () => {
      const body = fnOf(read(file), fn);
      const a = body.indexOf(ask), m = body.indexOf(makes);
      assert.ok(a > 0, `${fn} downloads without asking`);
      assert.ok(m > a, `${fn} makes the file before it asks`);
      assert.match(body, /return/, 'a refusal stops it');
    });
  }
  test('a chart\'s numbers ask it too, before the file is made', () => {
    const src = read('js/aichart.js'), i = src.indexOf("if (act === 'csv'){");
    const seg = src.slice(i, src.indexOf('return;', src.indexOf('downloadFile', i)));
    assert.ok(seg.indexOf("copyTakeAsk('chart')") > 0 && seg.indexOf("copyTakeAsk('chart')") < seg.indexOf('aiChartCsv('), 'the chart CSV is made without asking');
  });
  test('the clipboard copy of Discover\'s results asks the same grant (on the page: the clipboard forgets the press while the server answers)', () => {
    const body = fnOf(read('js/views/askcolumn.js'), 'askColCopyMany');
    assert.ok(body.indexOf('copyTakeMay()') > 0 && body.indexOf('copyTakeMay()') < body.indexOf('navigator.clipboard'));
  });
  test('the Board chart\'s Copy table asks the same grant (on the page, as every clipboard copy)', () => {
    const body = fnOf(read('js/views/homeboard.js'), 'hbCopyChartTable');
    assert.ok(body.indexOf('copyTakeMay()') > 0 && body.indexOf('copyTakeMay()') < body.indexOf('navigator.clipboard'));
  });
  test('Jambo\'s "act on these" Export is the list\'s own door, so it asks the same', () => {
    assert.match(read('js/cohort.js'), /k==='export'\)\s*\{\s*if\(typeof regExportCsv==='function'\)\s*regExportCsv\(\)/);
  });

  /* NEVER A BUTTON THAT LOOKS LIVE AND THEN FAILS: each drawn door is grey with the reason for whoever lacks it */
  const GREY = [
    ['js/app.js', 'data-page-export', 'the command bar\'s Export'],
    ['js/views/register.js', 'id="fold-export"', 'a stream\'s Export CSV'],
    ['js/cohort.js', 'data-cohort="${a.k}"', 'the "act on these" menu\'s Export'],
    ['js/views/intelligence.js', 'data-ig-export="${i}"', 'the Explorer\'s Export list'],
    ['js/views/reports.js', 'id="rep-export"', 'Reports\' Export'],
    ['js/views/reads.js', 'data-rdt-copy', 'the read table\'s Copy'],
    ['js/views/homeboard.js', "_hbMi('data-hb-copy-tab'", 'the Board chart\'s Copy table'],
  ];
  for (const [file, mark, what] of GREY) {
    test(`${what} is grey with the reason for whoever lacks the grant`, () => {
      const src = read(file), i = src.indexOf(mark);
      assert.ok(i > 0, mark + ' is gone');
      /* the grey must be on the very line that draws the door, not somewhere near it */
      const ln = src.slice(src.lastIndexOf('\n', i) + 1, src.indexOf('\n', i));
      assert.match(ln, /copyTakeDead\(\)/, what + ' is drawn live for everyone');
    });
  }
  test('Discover\'s Export menu and Import\'s sheet menu grey their rows and say why; Import\'s chip is not offered', () => {
    const ex = fnOf(read('js/views/reads.js'), 'dsnExportHtml');
    assert.match(ex, /copyTakeDead\(\)/); assert.match(ex, /copyTakeWhy\(\)/);
    const mig = read('js/views/migration.js');
    assert.match(mig, /const outRow = outMay \?[^\n]*\n[^\n]*copyTakeDead\(\)[^\n]*copyTakeWhy\(\)/);
    assert.match(mig, /if \(k\.total && \(typeof copyTakeMay !== 'function' \|\| copyTakeMay\(\)\)\) chips\.push/);
  });
  test('a chart\'s CSV button is grey with the reason; its picture buttons are not a spreadsheet and stay', () => {
    const fn = fnOf(read('js/aichart.js'), 'aiChartActionsHtml');
    assert.match(fn, /act === 'csv' && [^\n]*copyTakeMay\(\)/);
    assert.match(fn, /copyTakeDead\(\)/);
  });
  test('the grey reason is the same words as the one-file copy\'s, in both books', () => {
    const I = read('js/i18n.js');
    assert.equal((I.match(/\bst_copy_ask_sub:/g) || []).length, 2, 'English and Swedish');
    assert.match(CORE, /const copyTakeWhy = \(\) => copyTakeMay\(\) \? '' : i18t\('st_copy_ask_sub'\);/);
  });
});

/* ================================================================ R2 */
describe('R2 — money written in the contract\'s own words stays readable; everywhere else it stays hidden', () => {
  let h, W, P;
  const PAPER = /The total contract value is KES 48,000,000/;
  const MONEY = [/48[ ,. ]?000[ ,. ]?000/, /\b48(\.0)?\s?M\b/, /\b48[ ,.]?0{3}\s?(k|K)\b/];
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); P = await people(h, W, { canViewValues: true });
    /* the Viewer and the Editor here have no "see money"; the granted Editor and the Admin do */
    assert.equal((await W.admin.raw('/api/users/' + P.viewerId, { method: 'PATCH', body: { canViewValues: false } })).status, 200);
    P.editor = W.novalues;
  });
  after(async () => { await h.stop(); });

  test('signed out: neither the contract nor its list is read at all', async () => {
    assert.equal((await P.out.raw('/api/contracts/MK-A1')).status, 401);
    assert.equal((await P.out.raw('/api/contracts')).status, 401);
  });

  test('every role that may open the contract reads its wording whole, amounts included (the owner chose to leave it)', async () => {
    for (const [who, c] of [['Viewer', P.viewer], ['Editor without "see money"', P.editor], ['Editor with it', P.granted], ['Admin', P.admin]]) {
      const r = await c.raw('/api/contracts/MK-A1');
      assert.equal(r.status, 200, who);
      assert.match(JSON.stringify(r.json), PAPER, who + ': the contract\'s own words were changed for them');
    }
  });

  test('without "see money" the record\'s figure is hidden — on the contract, the list and the totals; with it, it is there', async () => {
    const valueOf = async c => (await c.json('/api/contracts/MK-A1')).value;
    const listed = async c => { const j = await c.json('/api/contracts?limit=200'); return (j.rows || []).find(x => x.id === 'MK-A1'); };
    for (const [who, c] of [['Viewer', P.viewer], ['Editor without "see money"', P.editor]]) {
      const v = await valueOf(c);
      assert.ok(v == null || v === '' || v === 0, who + ' got the figure on the contract: ' + v);
      const row = await listed(c);
      assert.ok(row, who + ' sees the contract in the list');
      assert.ok(row.value == null || row.value === '' || row.value === 0, who + ' got the figure in the list: ' + row.value);
      const stats = JSON.stringify(await c.json('/api/stats'));
      assert.ok(!MONEY.some(re => re.test(stats)), who + ' got the figure in the totals');
    }
    for (const [who, c] of [['Editor with "see money"', P.granted], ['Admin', P.admin]]) {
      assert.equal(Number(await valueOf(c)), 48000000, who + ' lost the figure');
      assert.equal(Number((await listed(c)).value), 48000000, who + ' lost the figure in the list');
    }
  });
});
