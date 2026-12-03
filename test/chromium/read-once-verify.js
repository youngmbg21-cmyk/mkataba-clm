/* Chromium verification: JAMBO READS A CONTRACT ONCE — BY HIMSELF, AS IT ARRIVES; THE PLAN IS AN EXTRA.
   ============================================================
   RE-POINTED 3 Dec 2026 (owner, 2 Dec 2026, decision 5 of the request-to-contract brief: "all contracts read once when
   they are created … only read [again] when you have added a plan"; reverses 27 Nov's "the one read starts on a person's
   press" and "it lands on its Plan tab"): a file dropped on Jambo's panel lands beside its paper, NOT on its Plan tab, and
   Jambo starts its ONE read by himself — the arrival reading first, then the clause read, no plan — and the notes come
   beside the paper when he is done, nobody pressing. The plan is an extra: once read, "Read again with a plan" opens the
   Plan tab with a suggested plan, and Read with this plan reads the clauses again carrying it, the plan answered. The
   model is stood in for. Every wait asks for a state, bounded; a missing part reports, never times out.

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
  const calls = [], plans = [];
  await page.route('**/api/ai/**', async r => {
    const u = r.request().url(), name = u.replace(/.*\/api\/ai\//, '').split('?')[0]; if (name !== 'usage') calls.push(name);
    const b = JSON.parse(r.request().postData() || '{}');
    if (name === 'breakdown') plans.push(Array.isArray(b.plan) ? b.plan.length : 0);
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
    /* the notes beside the paper, and what they are read off, said on a FAIL line: the tab, whether the read is still owed,
       what the read kept (points, triage), what pd2NotesPaint would draw (its notes and groups), and what holds it back */
    const whyOf = id => page.evaluate(id => { const c = getContract(id), o = {};
      const t = (k, f) => { try { o[k] = f(); } catch (e) { o[k] = 'ERR ' + String(e && e.message || e).slice(0, 80); } };
      t('tab', () => pdTab()); t('paperId', () => intel.paper && intel.paper.id); t('view', () => state.view); t('face', () => hbFace());
      t('readFirst', () => !!c.readFirst); t('owed', () => pd2ReadOwed(c)); t('done', () => pd2ReadDone(c)); t('busy', () => readOnceBusy(c));
      t('triageAt', () => !!(c.triage && c.triage.at)); t('triaging', () => !!c._triaging);
      t('stk', () => { const b = stkOf(c); return b ? { points: (b.points || []).length, plan: (b.plan || []).length } : null; });
      t('bdErr', () => (window._bd && _bd.err) || null);
      t('planRows', () => [...document.querySelectorAll('#ig-dock .pd2-fd-row')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)));
      t('fits', () => typeof insFits === 'function' ? insFits() : null); t('hidden', () => typeof pd2NotesHiddenGet === 'function' ? pd2NotesHiddenGet() : null);
      t('fill', () => typeof pd2FillOn === 'function' ? pd2FillOn(id) : null);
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
      return o; }, id);
    const seen = () => page.evaluate(() => ({ notes: document.querySelectorAll('#pd2-notes > *').length, found: document.querySelectorAll('#ig-dock .pd2-fd-row').length }));

    /* 1 · DROPPED, IT LANDS BESIDE ITS PAPER AND JAMBO READS IT BY HIMSELF */
    const A = await until(page, n0 => { if (state.contracts.length <= n0 || !document.getElementById('ig-canvas')) return null; const c = state.contracts[0];
      return (readOnceBusy(c) || (c.triage && c.triage.at)) ? { tab: pdTab(), plan: !!document.querySelector('#ig-dock .pd2-plan[data-pd2-plan="none"]'), id: c.id, readFirst: !!c.readFirst } : null; }, n0, 15000);
    check('1a a dropped file lands beside its paper, not held on its Plan tab, and Jambo starts reading it by himself', !!A && A.tab !== 'plan' && !A.plan && A.readFirst, A || { calls });
    const D0 = A ? await until(page, id => { const c = getContract(id); return c && !readOnceBusy(c) && c.triage && c.triage.at ? true : null; }, A.id, 20000) : null;
    check('1b one read, nobody pressing: the arrival reading first, then ONE clause read, without a plan',
      !!D0 && calls.indexOf('brief') >= 0 && calls.indexOf('breakdown') > calls.indexOf('brief') && plans.length === 1 && plans[0] === 0, { calls, plans });
    /* A WAIT ASKS FOR THE STATE, BOUNDED: the notes are laid out beside the paper once it has painted after the read */
    const N1 = D0 ? (await until(page, () => { const v = document.querySelectorAll('#pd2-notes > *').length; return v > 0 ? v : null; }, null, 6000)) : null;
    check('1c the notes come beside the paper when he is done', !!N1, N1 ? N1 : (A ? Object.assign({ seen: await seen() }, { why: await whyOf(A.id) }) : null));

    /* 2 · THE PLAN IS AN EXTRA: Read again with a plan */
    if (A && D0){
      /* RE-POINTED 3 Dec 2026 (seen by this check's own why: the panel held Jambo's first words on the upload, firstReadDue —
         "Speaks first on upload once", as ruled): the read line is the Dossier card's, reached the reader's way, by the
         panel's own "‹ Overview" press (data-pd-talk) when his words stand there */
      const talkWas = await page.evaluate(() => ({ glance: !!document.querySelector('#ig-dock #pd-glance'), shows: typeof pdTalkShows === 'function' ? pdTalkShows() : 'n/a',
        btn: !!document.querySelector('#ig-dock [data-pd-talk]'), key: typeof pdTalkKey === 'function' ? pdTalkKey() : 'n/a' }));
      if (!talkWas.glance){
        if (talkWas.btn) await page.click('#ig-dock [data-pd-talk]').catch(() => {});
        else await page.evaluate(() => { if (typeof pdTalkBack === 'function') pdTalkBack(); });
        await until(page, () => document.querySelector('#ig-dock #pd-glance') ? true : null, null, 4000);
      }
      const offer = await until(page, () => { const b = document.querySelector('#ig-dock [data-pd2-read-plan]'); return b && !b.disabled ? true : null; }, null, 6000);
      if (offer) await page.click('#ig-dock [data-pd2-read-plan]');
      const sug = offer ? await until(page, () => { const n = document.querySelectorAll('#ig-dock .pd2-ro-pl').length; return n && document.querySelector('#ig-dock [data-pd2-plan-usesug]') ? n : null; }, null, 6000) : null;
      check('1d once read, "Read again with a plan" is offered; pressed, the Plan tab offers a suggested plan, with Read with this plan', !!offer && !!sug, offer && sug ? null : { offer: !!offer, sug, talkWas, tab: await page.evaluate(() => pdTab()),
        /* SAYS WHY (3 Dec 2026): which face the card wears and what its read line holds, so a red names its cause */
        card: await page.evaluate(id => { const c = getContract(id), k = document.querySelector('#ig-dock [data-pd2-card]'), o = {};
          const t = (n, f) => { try { o[n] = f(); } catch (e) { o[n] = 'ERR ' + String(e && e.message || e).slice(0, 80); } };
          t('cls', () => k ? k.className : null); t('head', () => k ? (k.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160) : null);
          t('links', () => k ? [...k.querySelectorAll('button')].map(b => (b.textContent || '').trim() + (b.disabled ? ' (off)' : '')) : null);
          t('again', () => [...document.querySelectorAll('[data-pd2-read-again],[data-pd2-read-plan]')].map(b => (b.closest('[id]') || {}).id + (b.disabled ? ' off' : '')));
          t('read', () => dossierRead(c).read); t('busy', () => readOnceBusy(c)); t('may', () => mayActOn(c)); t('planMay', () => pd2PlanMay(c));
          t('bd', () => !!(c.breakdown && c.breakdown.ok)); t('glance', () => { const g = document.querySelector('#ig-dock #pd-glance'); return g ? g.className : null; });
          t('faces', () => ({ walk: pd2WalkOn(id), fill: pd2FillOn(id), brief: typeof pd2BriefUp === 'function' ? pd2BriefUp(id) : 'n/a',
            hist: typeof pd2HistUp === 'function' ? pd2HistUp(id) : 'n/a', deal: typeof pd2StandsUp === 'function' ? pd2StandsUp(id) : 'n/a',
            obd: typeof obdFaceFor === 'function' ? !!obdFaceFor(id) : 'n/a' }));
          t('dock', () => { const d = document.getElementById('ig-dock'); return d ? (d.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300) : null; });
          return o; }, A.id) });
      if (sug){
        await page.click('#ig-dock [data-pd2-plan-usesug]');
        const R = await until(page, () => document.querySelector('#ig-dock .pd2-plan.is-reading') ? true : null, null, 4000);
        check('2a the read with a plan shows its progress in the panel', !!R);
        const D1 = await until(page, id => !readOnceBusy(getContract(id)) ? true : null, A.id, 20000);
        check('2b the clauses are read again carrying the plan — a second clause read, and only one', !!D1 && plans.length === 2 && plans[1] > 0, { calls, plans });
        const D = D1 ? (await until(page, () => { const v = { notes: document.querySelectorAll('#pd2-notes > *').length, found: document.querySelectorAll('#ig-dock .pd2-fd-row').length }; return v.notes > 0 && v.found > 0 ? v : null; }, null, 6000)
          || await seen()) : null;
        const why = D && D.notes > 0 && D.found > 0 ? null : await whyOf(A.id);
        check('2c the notes stand beside the paper and the plan is answered', !!D && D.notes > 0 && D.found > 0, why ? Object.assign({}, D, { why }) : D);
      }
    }
    check('no page errors', errors.length === 0, errors.slice(0, 3));
  } catch (e) { check('ran to the end', false, String(e && e.message || e).slice(0, 300)); }
  await browser.close(); await h.stop();
  const bad = results.filter(r => !r.pass);
  console.log(`\n${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
