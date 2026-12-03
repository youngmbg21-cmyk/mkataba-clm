/* ============================================================
   CREATE LANDS CLEAN, AND AN OWED BOX IS AMBER (owner, 13 Oct 2026)
   ============================================================
   "when I click on draft agreement, it glitches and first pushes me to the
   contracts page then to image 2. Regarding image 1, where a field needs to be
   filled out and it is empty, it should be amber like the fields in image 2.
   Make this the case across the platform."

   1  New agreement, a company standard: the boxes the contract owes (the
      other party, the value, the start date) are amber while empty; who we
      are, their email and the end date are not; typing takes the amber off.
   2  A HaTi template's form: the same.
   3  Create draft on a company standard (the server mints it — slowed here so
      the gap is measurable): no frame between New agreement and Home's paper
      with Jambo's Dossier beside it shows anything else, and Fill in is NOT
      opened for the reader; the pressed button turns while it waits. (Until
      14 Oct 2026 the landing was the room's Details tab; then Fill in beside
      the paper; since 20 Oct 2026 the Dossier — owner: "it pushes me to fill
      without my asking".)
   4  Create draft on a HaTi template: the same, with no server between.
   5  The Fill in face, opened by the reader's own press on Still owed's
      Fill in ›: an owed date's face is amber like its neighbours.

     node test/chromium/create-lands-clean-verify.js
   ============================================================ */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'create-lands-clean');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const pause = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, detail) => { ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`); };
const waitFor = async (page, fn, ms = 8000) => { const end = Date.now() + ms;
  while (Date.now() < end) { if (await page.evaluate(fn).catch(() => false)) return true; await pause(100); } return false; };

/* What a box looks like to the reader: its own ground, or its date face's. */
/* RE-POINTED 20 Nov 2026 (#806, EVERY ENTRY FIELD IS OPEN, owner 19 Nov 2026): a field has no box and no fill any
   more, so an owed field "loses its amber box (the amber hint and the 'Not said yet' tag carry it)" — the cost the
   owner was shown before saying build. The claim stays "an owed, empty box is marked amber; typing takes it off":
   an owed box is marked (need-empty, needMark) and a typed box's hint reads amber (--st-amber-fg); a date's face
   carries the same mark (needMark puts it on the face). A box that is not owed carries neither. */
const TONES = sels => {
  const probe = document.createElement('div'); probe.style.color = 'var(--st-amber-fg)'; document.body.appendChild(probe);
  const amber = getComputedStyle(probe).color; probe.remove();
  const out = { amber };
  for (const [k, s] of Object.entries(sels)) {
    let el = document.querySelector(s);
    if (!el) { out[k] = null; continue; }
    const face = el.nextElementSibling && el.nextElementSibling.classList.contains('dp-face') ? el.nextElementSibling : null;
    if (face) { out[k] = face.classList.contains('need-empty'); continue; }
    out[k] = el.classList.contains('need-empty') && getComputedStyle(el, '::placeholder').color === amber;
  }
  return out;
};

/* Every animation frame from the press until Home's paper stands with the
   Dossier beside it: which screen stood in the window ('fill' = Fill in
   opened unasked). */
/* RE-POINTED 22 Oct 2026 (the first-timer rounds, "He speaks"): Jambo's first words beside the new paper ('jb') are a landing too */
/* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "when you create a new agreement, the [notes] do not appear
   until the contract is read … add a plan if you want or not then it reads"): a new paper lands beside its Plan tab, the
   plan offered and nothing read yet ('plan' — the panel's Plan tab before the read, data-pd2-plan="none"); the Dossier
   ('cd') and his words ('jb') stay landings for a paper that was read */
const PLAN_UP = () => typeof pdTab === 'function' && pdTab() === 'plan' && !!document.querySelector('#ig-dock .pd2-plan[data-pd2-plan="none"]');
/* RE-POINTED 3 Dec 2026, two rulings of 2 Dec 2026: A NEW DRAFT OPENS STRAIGHT IN FILL IN (Round I: "The draft opens
   straight in Fill-in, showing only the missing blanks", for a template's draft alike; roomHomeLand → roomArrivesInFill →
   pdFillGo, which fills ON THE PAPER — pd2FillOn) and JAMBO READS IT BY HIMSELF AS IT ARRIVES (owner's decision 5:
   READ_ON_ARRIVAL; the plan an extra, so the Plan tab is no landing). The landing is Home's paper with Fill in open on
   it ('fillp'); until the one Fill in door has the paper drawn, Home's paper stands with its Dossier ('cd') — the same
   screen; the old form face ('fill'), the Plan tab ('plan') or any other page is a frame of another screen */
const WATCH = () => { window._frames = []; let n = 0;
  const planUp = () => typeof pdTab === 'function' && pdTab() === 'plan' && !!document.querySelector('#ig-dock .pd2-plan[data-pd2-plan="none"]');
  const fillUp = () => state.view === 'dashboard' && typeof pd2FillOn === 'function' && window.intel && intel.paper && pd2FillOn(intel.paper.id) && !!document.getElementById('pd2-fill-head');
  const tick = () => { const s = document.getElementById('na-root') ? 'na' : document.getElementById('pd-fillface') ? 'fill' : fillUp() ? 'fillp'
      : (state.view === 'dashboard' && planUp()) ? 'plan' : document.getElementById('pd-glance') ? 'cd'
      : (state.view === 'dashboard' && document.querySelector('#ig-dock .pd-trail .pd-back') && document.querySelector('#ig-dock .jb-turn')) ? 'jb' : ('other:' + state.view);
    window._frames.push(s); if (s !== 'fillp' && n++ < 2000) requestAnimationFrame(tick); };
  requestAnimationFrame(tick); };
const FILL_UP = () => state.view === 'dashboard' && typeof pd2FillOn === 'function' && window.intel && intel.paper && pd2FillOn(intel.paper.id) && !!document.getElementById('pd2-fill-head') && !document.getElementById('na-root');

/* RE-POINTED 22 Oct 2026 (the first-timer rounds, round 4 "He speaks"): a new draft's panel turns to
   Jambo's first words once; the reader's own ‹ back (the trail's .pd-back) returns it to the Dossier */
const pastFirstWords = async page => {
  const end = Date.now() + 8000;
  while (Date.now() < end){
    const s = await page.evaluate(PLAN_UP).catch(() => false) ? 'plan' : await page.evaluate(() => document.getElementById('pd-glance') ? 'cd' : document.querySelector('#ig-dock .jb-turn') ? 'jb' : '').catch(() => '');
    if (s === 'cd' || s === 'plan') return true;
    if (s === 'jb'){ await page.evaluate(() => { const b = document.querySelector('#ig-dock .pd-trail .pd-back'); if (b) b.click(); }).catch(() => {}); }
    await new Promise(r => setTimeout(r, 120));
  }
  return false;
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  const W = await seedWorkspace(h, { approvalRules: [] });
  const tpl = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Restaurant Franchise Agreement', description: 'Franchising', category: 'sales', folder: '' } });
  const tid = tpl.template.id; const tdet = await W.admin.json('/api/templates/' + tid); const tv = tdet.versions[0].id;
  await W.admin.json(`/api/templates/${tid}/versions/${tv}`, { method: 'PUT', body: { blocks: [
    { orderIndex: 0, blockType: 'heading', content: 'Restaurant Franchise Agreement' },
    { orderIndex: 1, blockType: 'fixed_text', content: 'Made on {{signed_on}} between {{org_name}} and {{franchisee}}.' }, { orderIndex: 2, blockType: 'signature_block', content: 'Company' } /* f1409: a place to sign */],
    fields: [{ fieldKey: 'org_name', label: 'Our company', fieldType: 'short_text', defaultValue: '{{org.company_name}}' },
      { fieldKey: 'franchisee', label: 'Franchisee name', fieldType: 'short_text' },
      { fieldKey: 'signed_on', label: 'Signed on', fieldType: 'date' }] } });
  await W.admin.json(`/api/templates/${tid}/versions/${tv}/publish`, { method: 'POST', body: { changeNote: 'v1' } });

  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' }); await pause(400);
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go'); await pause(2400);
    await page.evaluate(async () => { try { await tplLibRefresh(); } catch (_) {} setView('register'); }); await pause(700);

    /* ===== 1. A COMPANY STANDARD'S FORM ===== */
    await page.evaluate(id => openNewAgreement({ pick: { kind: 'lib', id } }), tid);
    const up = await waitFor(page, () => !!document.getElementById('ce-counterparty'));
    const SEL = { party: '#ce-party', cp: '#ce-counterparty', email: '#ce-cpemail', value: '#ce-value', start: '#ce-effDate', end: '#ce-expiry' };
    let t = up ? await page.evaluate(TONES, SEL) : {};
    await page.screenshot({ path: path.join(OUT, '01-company-form.png') });
    check('1a the other party, the value and the start date are amber while empty',
      t.cp === true && t.value === true && t.start === true, JSON.stringify(t));
    check('1b who we are, their email and the end date are not',
      t.party === false && t.email === false && t.end === false, JSON.stringify(t));
    await page.fill('#ce-counterparty', 'Nordic Bites AB');
    /* RE-POINTED 24 Oct 2026, the one door: the search box (#na-q) sits behind
       "Search all our paper" now, so the answer is left by blurring the box */
    await page.evaluate(() => document.getElementById('ce-counterparty').blur());
    t = await page.evaluate(TONES, SEL);
    check('1c typing an answer takes the amber off', t.cp === false && t.value === true, JSON.stringify(t));

    /* ===== 3. CREATE ON A COMPANY STANDARD: NO OTHER SCREEN BETWEEN ===== */
    await page.route('**/api/templates/*/contracts', async r => { await pause(700); await r.continue(); });
    await page.evaluate(WATCH);
    await page.click('#na-create');
    await pause(150);
    const busy = await page.evaluate(() => { const b = document.getElementById('na-create');
      return { up: !!document.getElementById('na-root'), disabled: !!(b && b.disabled), ring: !!(b && b.querySelector('.ob-spin')) }; });
    check('3a while the server makes it, the page stays and the pressed button turns',
      busy.up && busy.disabled && busy.ring, JSON.stringify(busy));
    const cd1 = await waitFor(page, FILL_UP, 10000);
    await pause(200);
    let frames = await page.evaluate(() => window._frames || []);
    const others1 = frames.filter(f => f !== 'na' && f !== 'cd' && f !== 'fillp');
    check('3b New agreement hands straight over to Home\'s paper, Fill in open on it (never the Plan tab, never the form face) — no frame of another screen',
      cd1 && others1.length === 0 && frames.includes('na') && frames[frames.length - 1] === 'fillp', `${frames.length} frames · others ${JSON.stringify([...new Set(others1)])} · landed ${cd1}`);
    await page.screenshot({ path: path.join(OUT, '02-complete.png') });
    await pastFirstWords(page);

    /* ===== 5. IN STILL OWED'S GRID, AN OWED DATE IS AMBER TOO ===== */
    /* RE-POINTED 28 Oct 2026 (owner picked "Fill in the contract"): the owed boxes stand in the form the Dossier's one
       Fill in door opens (pdFillOpen), not on the Dossier */
    /* RE-POINTED 1 Dec 2026 (#1175, owner: "never skip a process"): a new agreement is read before it is filled in, so the
       one Fill in door opens once Jambo's read stands — stored as the arrival reading with a step that answered
       (contractReadDone), as the read leaves it; the question (every owed date wears its neighbours' amber) is unchanged */
    await page.evaluate(async () => { const c = pdContract(); if (!c) return;
      c.triage = { at: new Date().toISOString(), by: 'Jambo', steps: { brief: { ok: true } } };
      persist(c); if (typeof flushSaves === 'function') await flushSaves(); });
    await page.evaluate(() => { const c = pdContract(); if (c) pdFillOpen(c.id); });
    await waitFor(page, () => !!document.querySelector('#pd-og .pd-og-row.is-amb .dp-face'), 5000);
    /* RE-POINTED 1 Dec 2026 (#1177, "a box being typed in is white"): Fill in puts the caret in the first owed box, which
       drops its amber while typed in, and its edge turns over 0.12s (measured mid-turn on GitHub: rgb(202, 150, 52)) — the
       question is about owed boxes at rest, so the caret is let go and the turn waited for, bounded */
    await page.evaluate(() => { const a = document.activeElement; if (a && a.closest && a.closest('#pd-og')) a.blur(); });
    await waitFor(page, () => ![...document.querySelectorAll('#pd-og .pd-og-in, #pd-og .dp-face')].some(e => e.getAnimations().length), 3000);
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): an owed box is marked by an amber EDGE on a clear box,
       not an amber fill; the claim is unchanged — every owed date's face wears exactly what its owed neighbours (the owed
       text boxes) wear, fill and edge, and that is an amber mark */
    const cdt = await page.evaluate(() => {
      const probe = document.createElement('div'); probe.style.background = 'var(--st-amber-bg)'; probe.style.color = 'var(--st-amber-fg)'; probe.style.borderColor = 'var(--st-amber-dot)'; document.body.appendChild(probe);
      const amber = [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).color, getComputedStyle(probe).borderTopColor]; probe.remove();
      const look = el => { const c = getComputedStyle(el); return c.backgroundColor + ' / ' + c.borderBottomColor; };
      const nb = [...document.querySelectorAll('#pd-og .pd-og-row.is-amb .pd-og-in:not(.dp-native)')].filter(e => !e.closest('.dp-wrap, .dp') && e.getClientRects().length);
      const want = nb.length ? look(nb[0]) : null;
      const faces = [...document.querySelectorAll('#pd-og .pd-og-row.is-amb .dp-face')];
      return { n: faces.length, want, isAmber: !!want && amber.some(a => want.includes(a)), amber: faces.filter(f => look(f) === want).length, faces: faces.map(look) };
    });
    check('5a every owed date in the grid wears the amber its neighbours wear', cdt.n > 0 && cdt.isAmber && cdt.amber === cdt.n, JSON.stringify(cdt));
    await page.unroute('**/api/templates/*/contracts');
    await page.evaluate(() => { const b = document.getElementById('cd-later'); if (b) b.click(); }); await pause(500);
    await page.evaluate(() => setView('register')); await pause(500);

    /* ===== 2. A HATI TEMPLATE'S FORM ===== */
    await page.evaluate(() => openNewAgreement({ pick: { kind: 'tid', id: 'RM' } }));
    const up2 = await waitFor(page, () => !!document.getElementById('wz-counterparty'));
    t = up2 ? await page.evaluate(TONES, { cp: '#wz-counterparty', email: '#wz-cpemail' }) : {};
    await page.screenshot({ path: path.join(OUT, '03-hati-form.png') });
    check('2a a HaTi template: the other party is amber while empty, their email is not',
      t.cp === true && t.email === false, JSON.stringify(t));

    /* ===== 4. CREATE ON A HATI TEMPLATE ===== */
    await page.fill('#wz-counterparty', 'Popup Test Ltd');
    await page.evaluate(WATCH);
    await page.click('#na-create');
    const cd2 = await waitFor(page, FILL_UP, 10000);
    await pause(200);
    frames = await page.evaluate(() => window._frames || []);
    const others2 = frames.filter(f => f !== 'na' && f !== 'cd' && f !== 'fillp');
    const left2 = await page.evaluate(() => { const c = getContract(intel.paper && intel.paper.id); return c ? detailsOf(c).left : -1; });
    check('4a a HaTi template hands straight over too, Fill in open on its paper', cd2 && others2.length === 0 && left2 > 0 && frames[frames.length - 1] === 'fillp',
      `${frames.length} frames · others ${JSON.stringify([...new Set(others2)])} · landed ${cd2} · details left ${left2}`);

    check('9 no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) { fail++; console.log('FAIL  the run threw — ' + e.message); }
  await browser.close(); await h.stop();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
