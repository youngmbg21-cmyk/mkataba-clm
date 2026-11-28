/* Chromium verification: JAMBO READS A CONTRACT ONCE (owner's yes to the drawing "Read once", 27 Nov 2026).
   ============================================================
   A file dropped on Jambo's panel lands on its Plan tab with nothing read (no AI route called) and no notes beside the
   paper; a suggested plan is offered; Read with this plan runs ONE read — the arrival reading first, then the clause
   read with the plan — and only then do the notes come beside the paper and the plan answer its lines. The model is
   stood in for. Every wait asks for a state, bounded; a missing part reports, never times out.

   Run: node test/chromium/read-once-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');
const { mkDocx, para, styledPara, WORD_PARTS } = require('../docxfix');

const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const results = [];
const check = (name, pass, detail) => { results.push({ name, pass: !!pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + JSON.stringify(detail) : ''}`); };
const until = async (page, fn, arg, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 120)); } return null; };
const LEASE = `OFFICE LEASE AGREEMENT\n\nThis Office Lease Agreement is made between Highland Corporate Ltd (the "Tenant") and Westlands Properties Ltd (the "Landlord").\n\n1. Premises\nThe Landlord lets to the Tenant the offices on the fourth floor of Westlands Tower, Nairobi.\n\n2. Term\nThe term is three (3) years from the start date and may be renewed by written agreement.\n\n3. Rent\nThe Tenant shall pay rent of KES 450,000 per month in advance on the first day of each month. The rent may be reviewed once a year.\n\n4. Repairs\nThe Landlord keeps the structure and common areas in repair. The Tenant keeps the interior in good order.\n\n5. Termination\nEither party may terminate on six (6) months written notice.\n\n6. Governing Law\nThis Agreement is governed by the laws of Kenya.\n`;

(async () => {
  const h = await startHati();
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const calls = [];
  await page.route('**/api/ai/**', async r => {
    const u = r.request().url(), name = u.replace(/.*\/api\/ai\//, '').split('?')[0]; if (name !== 'usage') calls.push(name);
    const b = JSON.parse(r.request().postData() || '{}');
    if (name === 'breakdown') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ head: 'Office lease', regions: [{ name: 'Lease' }],
      points: [{ region: 1, title: 'Leaving early', quote: 'six (6) months written notice', clause: '5', status: 'look', plan: 1 }], plan: b.plan || [] }) });
    if (name === 'obligations') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [] }) });
    if (name === 'playbook') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ verdicts: [] }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await until(page, () => typeof window.pdDropTake === 'function' && !!window.REMOTE && !!window.REMOTE.me, null, 12000);
    await page.evaluate(() => { state.aiConfigured = true; });
    const n0 = await page.evaluate(() => state.contracts.length);
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "The notes come up beside the paper when he is done", Handbook 2.2):
       the notes stand beside the paper's own lines, so the file dropped is one whose wording IS the paper — a Word file. A
       .txt is drawn as its file in a frame ("a text file keeps its frame", uploadDocBody, J-3.4): the frame is a separate
       document no note can stand beside, and the Clauses tab has no rows in it. The same lease, the same pins. */
    /* RE-POINTED 28 Nov 2026: the lease as Word writes it — its clause titles in Heading 1 with Word's own numbering, as
       upload-structure-verify builds its file. A plain paragraph "5. Termination" is wording, and HaTi never invents a
       clause from it (THE UPLOAD: numbering a WALK, never invented), so a plain-paragraph file had no § 5 for the note */
    const leaseBody = LEASE.split(/\n+/).filter(Boolean).map((t, i) => { const h = /^(\d+)\.\s+(.+)$/.exec(t);
      return i === 0 ? styledPara('Title', null, 0, t) : h ? styledPara('Heading1', 1, 0, h[2]) : para(t); }).join('');
    const leaseDocx = Buffer.from(mkDocx(leaseBody, { parts: WORD_PARTS })).toString('base64');
    await page.evaluate(b => pdDropTake(new File([Uint8Array.from(atob(b), ch => ch.charCodeAt(0))], 'Office Lease.docx',
      { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })), leaseDocx);
    const A = await until(page, n0 => state.contracts.length > n0 && document.querySelector('#ig-dock .pd2-plan') ? { tab: pdTab(), face: document.querySelector('#ig-dock .pd2-plan').getAttribute('data-pd2-plan'), notes: document.querySelectorAll('#pd2-notes > *').length, id: state.contracts[0].id } : null, n0, 15000);
    check('1a a dropped file lands on its Plan tab, before Jambo reads', !!A && A.tab === 'plan' && A.face === 'none', A);
    check('1b nothing is read on arrival: no AI route called', calls.length === 0, calls);
    check('1c no notes beside the clean paper', !!A && A.notes === 0, A);
    const sug = await page.evaluate(() => document.querySelectorAll('#ig-dock .pd2-ro-pl').length);
    check('1d a suggested plan is offered, with Read with this plan', sug >= 1 && await page.evaluate(() => !!document.querySelector('[data-pd2-plan-usesug]')), { sug });
    if (A){
      await page.click('[data-pd2-plan-usesug]');
      const R = await until(page, () => document.querySelector('#ig-dock .pd2-plan.is-reading') ? true : null, null, 4000);
      check('2a the read shows its progress in the panel', !!R);
      const D0 = await until(page, id => !readOnceBusy(getContract(id)) ? true : null, A.id, 20000);
      /* A WAIT ASKS FOR THE STATE, BOUNDED: the notes are laid out beside the paper once it has painted after the read */
      const D = D0 ? (await until(page, () => { const v = { notes: document.querySelectorAll('#pd2-notes > *').length, found: document.querySelectorAll('#ig-dock .pd2-fd-row').length }; return v.notes > 0 && v.found > 0 ? v : null; }, null, 6000)
        || await page.evaluate(() => ({ notes: document.querySelectorAll('#pd2-notes > *').length, found: document.querySelectorAll('#ig-dock .pd2-fd-row').length }))) : null;
      check('2b the arrival reading ran before the clause read', calls.indexOf('breakdown') > calls.indexOf('brief') && calls.indexOf('brief') >= 0, calls);
      check('2c one clause read, no second', calls.filter(x => x === 'breakdown').length === 1, calls);
      /* what the notes beside the paper are read off, said on the FAIL line: the tab, whether the read is still owed, what
         the read kept (points, triage), what pd2NotesPaint would draw (its notes and groups), and what holds it back */
      const why = D && D.notes > 0 && D.found > 0 ? null : await page.evaluate(id => { const c = getContract(id), o = {};
        const t = (k, f) => { try { o[k] = f(); } catch (e) { o[k] = 'ERR ' + String(e && e.message || e).slice(0, 80); } };
        t('tab', () => pdTab()); t('paperId', () => intel.paper && intel.paper.id); t('view', () => state.view); t('face', () => hbFace());
        t('readFirst', () => !!c.readFirst); t('owed', () => pd2ReadOwed(c)); t('done', () => pd2ReadDone(c)); t('busy', () => readOnceBusy(c));
        t('triageAt', () => !!(c.triage && c.triage.at)); t('triaging', () => !!c._triaging);
        t('stk', () => { const b = stkOf(c); return b ? { points: (b.points || []).length, plan: (b.plan || []).length } : null; });
        t('bdErr', () => (window._bd && _bd.err) || null);
        t('planRows', () => [...document.querySelectorAll('#ig-dock .pd2-fd-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)));
        t('fits', () => typeof insFits === 'function' ? insFits() : null); t('hidden', () => typeof pd2NotesHiddenGet === 'function' ? pd2NotesHiddenGet() : null);
        t('zoom', () => { const z = document.querySelector('#ig-paper .ig-zoom'); return z ? { red: !!z.querySelector('.ig-redpaper'), clean: !!z.querySelector('.ig-redpaper.is-clean'), sign: !!z.querySelector('.ig-signpaper'), has: z.classList.contains('has-pd2') } : null; });
        t('canvas', () => !!document.getElementById('ig-canvas'));
        /* the paper itself: a frame (a file shown as a file) holds no lines a note can stand beside */
        t('paper', () => { const cv = document.getElementById('ig-canvas'); return cv ? { frames: cv.querySelectorAll('iframe').length, wording: !!cv.querySelector('[data-upwording]'),
          heads: cv.querySelectorAll('h1,h2,h3,h4,.doc-t-h').length, nums: cv.querySelectorAll('.doc-t-n').length, chars: (cv.textContent || '').replace(/\s+/g, ' ').trim().length } : null; });
        t('notes', () => pd2Notes(c).length);
        t('points', () => { const cv = document.getElementById('ig-canvas'); const r = pd2ClausePoints(c, cv); return { rows: r.rows.length, pts: r.pts.length }; });
        /* read where the notes read it: over the paper's own rows (pd2ClausePoints' ctx), never the Clauses tab's held rows */
        t('review', () => { const b = stkOf(c); if (!b) return null; const rows = docXrayRows(c, document.getElementById('ig-canvas')) || [];
          return stkReview(c, b, { rows, nums: stkNumsOf(rows) }).map(p => [p.status, p.at, !!p.done, p.clause].join('/')); });
        t('groups', () => { const cv = document.getElementById('ig-canvas'); return pd2Groups(c, cv, [], {}).length; });
        return o; }, A.id);
      check('2d the notes come beside the paper and the plan is answered', !!D && D.notes > 0 && D.found > 0, why ? Object.assign({}, D, { why }) : D);
    }
    check('no page errors', errors.length === 0, errors.slice(0, 3));
  } catch (e) { check('ran to the end', false, String(e && e.message || e).slice(0, 300)); }
  await browser.close(); await h.stop();
  const bad = results.filter(r => !r.pass);
  console.log(`\n${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
