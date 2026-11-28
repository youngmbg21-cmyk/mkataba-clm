/* STILL OWED, THE LEGORA WAY, EVERY DRAWN PART (owner picked "The Legora way"
   by name, 20 Oct 2026, from the four drawn options; it REVERSES round 8's
   "Owed first" face, whose drawn parts this file pinned until then;
   js/paperdesk.js pdOgHtml, pdOgFacts, pdOgConfirm, pdKtHtml)

   WHAT THIS PINS, driven in a real browser by a colleague who may not re-file
   (Restricted Legal), then by an admin, on an uploaded freight framework with
   blanks, a company form with answers not yet in its wording, an NDA whose
   wording says both facts, and an employment agreement in a private stream
     1 the head: "Still owed · N"; the grid's columns "Fact · where Jambo read
       it" · "Jambo read" · Confirm; each row says where it lands ("§3 on the
       paper"), a press on it lands on the spot through the one lander
     2 our standard as the reading in the box: "Our standard for <kind>: 90
       days"; Confirm stores it through the box's own writer, the paper shows
       it, the server holds it
     3 the answered ones are Key terms' lines under the grid, folded
     4 the company form: "3 answers are on the paper as you typed them, not
       yet in the wording." · Fill the document in Still owed; the paper's
       typed answers underlined, dotted; pressed, the wording carries them
     6 the owner's three screens: the first owed row in view, nothing sideways
     8 an NDA: both facts read — "· N read from the wording · Confirm all N",
       each row "§5" with the passage quoted, its reading in the box; Confirm
       all stores both; the rows say saved
     9 a private stream: the Dossier says who may open it; base pay is its
       row's Edit pay; What Jambo read waits for the press, its cost said
    10 nothing of Jambo sits over the grid at the owner's three screens —
       re-pointed 21 Oct 2026 (Chambers): the perch is gone, so no perched
       bird is drawn anywhere beside the paper
    11 no face, so the size stays the paper's own, above the sheet
   NOT CARRIED, by the pick (said to the owner): the face's "N of M done"
   head, its card frames, the stream chips and their Ask an admin, the Pay
   table beside the paper (the Board card keeps it).
   Waits ask for the state, bounded; a missing part reports.
   Run: node test/chromium/owed-first-as-drawn-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const H = require('../helpers');
const TF = require('../../js/templateform.js');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = process.env.HATI_SHOT_DIR || '';
let failures = 0;
const check = (name, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
  if (!pass) failures++;
};
const shot = async (page, name) => { if (!OUT) return; try { await page.screenshot({ path: path.join(OUT, name + '.png') }); } catch (_) {} };
const WORDING = ['<h1>FRAMEWORK AGREEMENT FOR FREIGHT SERVICES</h1>',
  '<p>between Highland Corporate Ltd (the “Customer”) and Baltic Freight Oy, Helsinki (the “Carrier”)</p>',
  '<h4>1. Scope</h4><p>1.1 The Carrier carries goods for the Customer by road and sea.</p>',
  '<h4>2. Parties</h4><p>2.1 The Carrier’s address is [Carrier address].</p>',
  '<h4>3. Term</h4><p>3.1 This Agreement starts on [Start date] and runs for two years. Either Party may end it on [Notice period] written notice.</p>',
  '<h4>4. Rates</h4><p>4.1 The expected yearly spend is [Expected yearly value].</p>'].join('');
const upload = { id: 'MK-0405', name: 'Framework agreement', counterparty: 'Baltic Freight Oy', party: 'Highland Corporate Ltd', folder: 'proc', status: 'Draft', source: 'upload', format: 'rich', value: 0,
  template: null, fields: { up_carrier_address: 'Satamakatu 4, Helsinki' }, redlineText: WORDING, upload: { fileName: 'MK-0405.docx', fileHash: 'h-0405', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  metadata: { currency: 'KES' }, comments: [], rounds: [], versions: [], signatures: [], compliance: { consent: false }, audit: [] };

(async () => {
  const h = await H.startHati({ HATI_AGENTS_AUTO: 'off' });
  const W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
  const form = { templateId: 'T-FR', templateName: 'Freight framework', versionNumber: 2,
    fields: [{ fieldKey: 'carrier', label: 'Carrier', fieldType: 'text', required: true },
      { fieldKey: 'notice', label: 'Notice period', fieldType: 'text', required: true },
      { fieldKey: 'route', label: 'Routes', fieldType: 'text', required: false },
      { fieldKey: 'lane', label: 'Lane', fieldType: 'text', required: false }],
    values: {}, blocks: [{ blockType: 'heading', content: 'Framework agreement for freight services', orderIndex: 0 },
      { blockType: 'field_group', content: 'The Carrier is {{carrier}}. Either party may end it on {{notice}} notice. Routes: {{route}}. Lane: {{lane}}.', orderIndex: 1 }] };
  const wording = TF.templateFormDocHtml(form);
  form.filledSig = JSON.stringify([]);
  form.values = { carrier: 'Baltic Freight Oy', route: 'Sweden–Finland', lane: 'Road' };
  const company = { id: 'MK-0410', name: 'Freight framework', counterparty: 'Baltic Freight Oy', folder: 'proc', status: 'Draft', template: null, format: 'rich', value: 0,
    templateForm: form, redlineText: wording, fields: {}, metadata: { currency: 'KES' }, comments: [], rounds: [], versions: [], signatures: [], audit: [] };
  /* 8 and 9 (pass 2): an NDA whose wording says both facts, and an employment agreement in a private stream */
  const NDA_TXT = 'MUTUAL NON-DISCLOSURE AGREEMENT\n\n1. Parties\nBetween Highland Corporate Ltd and Kettle & Co.\n\n5. Confidentiality\nThis is a mutual agreement: each party keeps the other party\'s confidential information secret. The obligations of confidentiality shall survive for a period of three (3) years following termination.';
  const nda = Object.assign({}, upload, { id: 'MK-0406', name: 'Mutual NDA with Kettle & Co', counterparty: 'Kettle & Co', fields: {}, valueType: 'none', metadata: { currency: 'KES', category: 'nda' },
    redlineText: '<h1>MUTUAL NON-DISCLOSURE AGREEMENT</h1><h4>5. Confidentiality</h4><p>Each party keeps the other\'s information secret, for three (3) years following termination.</p>',
    upload: { fileName: 'MK-0406.docx', fileHash: 'h-0406', mime: upload.upload.mime, extractedText: NDA_TXT } });
  const job = Object.assign({}, upload, { id: 'MK-0407', name: 'Employment agreement — CFO', counterparty: 'Annika Holm', folder: 'corp', fields: {}, metadata: { currency: 'KES', category: 'employment' },
    redlineText: '<h1>EMPLOYMENT AGREEMENT</h1><h4>2. Start</h4><p>The Employee starts on [Start date].</p>', upload: { fileName: 'MK-0407.docx', fileHash: 'h-0407', mime: upload.upload.mime },
    pay: { every: 'month', parts: [{ id: 'p1', label: 'Bonus', every: 'year', amount: null, words: 'up to 30 % of base pay' }] } });
  for (const c of [upload, company, nda, job]) await W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  const meA = (await W.admin.json('/api/bootstrap')).me;
  await W.admin.json('/api/private-streams/corp', { method: 'PUT', body: { on: true, ids: [meA.id] } });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    const until = async (fn, arg, ms = 8000) => { let v; const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { v = await page.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await page.waitForTimeout(120); }
      return v; };
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'restricted@example.co.ke'); await page.fill('#li-pass', 'their-own-pass-9'); await page.click('#li-go');
    await until(() => window.state && state.contracts && state.contracts.some(c => c.id === 'MK-0405'), null, 20000);
    await page.keyboard.press('Escape').catch(() => {});
    const openFill = async id => { await page.evaluate(async i => { const c = getContract(i); if (c._light && window.ensureFull) await ensureFull(c); setView('dashboard'); pdOpenOnHome(i, 'copilot'); }, id);
      await until(i => window.intel && intel.paper && intel.paper.id === i && !!document.getElementById('ig-canvas'), id, 15000);
      await page.evaluate(i => pdFillOpen(i), id);
      /* RE-POINTED 28 Oct 2026 (owner picked "Fill in the contract"): the door opens the form beside the paper (when
         something is owed); it is up once its first box is in the hand */
      await until(i => !!document.querySelector(`#pd-og[data-pd-og-for="${i}"] tr.pd-og-row`), id, 10000);
      await until(() => !pdFormShows() || !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#pd-og.is-form')), null, 4000);
      await page.waitForTimeout(400); };
    const GRID = () => { const og = document.getElementById('pd-og'); if (!og) return null; const t = el => (el ? el.innerText : '').replace(/\s+/g, ' ').trim();
      /* RE-POINTED 23 Oct 2026 (Spine): no Needs you head; the Fill in stage's line carries the count */
      /* RE-POINTED 28 Oct 2026 (Fill in the contract): the count heads the form ("N needed · K of M ready") */
      /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the form stands in THE MIDDLE (pd2FormMidOpen), its
         head there; the columns are named for a screen reader only (the quiet list), so their words are read as written */
      return { head: t(document.querySelector(':is(#ig-dock, .pd2-fm-mid) .pd-fm-h [data-pd-fm-count]')), cols: [...og.querySelectorAll('thead th')].map(t),
        rows: [...og.querySelectorAll('tr.pd-og-row')].map(r => ({ k: r.getAttribute('data-pd-og-row'), cls: r.className, src: t(r.querySelector('.pd-og-src')),
          chip: t(r.querySelector('.pd-og-cl')), ok: !!r.querySelector('[data-pd-og-ok]'), box: (r.querySelector('.pd-og-v input, .pd-og-v select') || {}).value })) }; };

    /* 1 the head, the columns, where each lands */
    await openFill('MK-0405');
    const G = await page.evaluate(GRID);
    /* RE-POINTED 22 Oct 2026 (owner picked "1 · Checklist"): the head is "Needs you N" */
    /* RE-POINTED 23 Oct 2026 (owner picked "Marquee"): the head is in small capitals, so its read words are capitals */
    check('1a the form says "N needed"; the columns "Fact · where Jambo read it" · "Jambo read" · where it came from', /^\d+ needed/i.test(G.head) && /^FACT · WHERE JAMBO READ IT$/i.test(G.cols[0] || '') && /^JAMBO READ$/i.test(G.cols[1] || ''), JSON.stringify({ head: G.head, cols: G.cols }));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): a blank's row says "§ · quote" — its section and the
       paper's own sentence round the blank (pd2FormRegroup, pd2BlankQuote) — where the old row said "§3 on the paper" */
    /* RE-POINTED 26 Nov 2026 (owner, #1035: "For counter party contracts or 3rd party contracts, they should be filled in
       using their tools"): every upload is their paper (uploadBlanksTheirs), so its spaces — the start date, the notice
       period, the yearly value — are no rows of our form, no box is offered for them, no "§3" lands on them, and Fill in
       on the paper says it is their paper (pd2FillHeldSay) and marks nothing. What 1c, 1e and 2 pinned on those spaces
       (where each lands, our standard read into the box) is held where it still stands: our own paper's question, in 4. */
    const T1 = await page.evaluate(() => { const c = getContract('MK-0405'), d = detailsOf(c);
      return { blanks: (d.items || []).filter(x => x && x.kind === 'blank').map(x => x.key), why: pd2FillHeldWhy(c),
        boxes: document.querySelectorAll('#pd-og [data-blankf], #pd-og [data-pd-og-spot^="up_"]').length }; });
    check('1c their paper: its spaces are no rows of our form and no box is offered for them', !G.rows.some(r => /^up_/.test(r.k || '')) && G.rows.some(r => r.k === 'effDate')
      && T1.blanks.length === 0 && T1.boxes === 0 && T1.why === 'theirs', JSON.stringify({ rows: G.rows.map(r => r.k), T1 }));
    /* the card's door with a detail of our record owed (no place on their paper) opens the details form, none of its rows
       the paper's spaces; with nothing owed it says the paper is theirs (pdFillGo, 26 Nov 2026) */
    const owed1e = await page.evaluate(() => pd2TheirsDetailsOwed(getContract('MK-0405')));
    await page.evaluate(() => pdFillGo('MK-0405'));
    const said = owed1e
      ? await until(() => (pdFormShows() && ![...document.querySelectorAll('#pd-og [data-pd-og-row]')].some(e => /^up_/.test(e.getAttribute('data-pd-og-row') || ''))) ? 'form' : null, null, 4000)
      : await until(() => { const t = (document.getElementById('toast-root') || {}).textContent || ''; return t.includes(i18t('pd2_fill_theirs')) ? t : null; }, null, 4000);
    const T1e = await page.evaluate(() => ({ head: !!document.getElementById('pd2-fill-head'), on: pd2FillOn('MK-0405'), lines: document.querySelectorAll('#ig-canvas [data-pd2-bl]').length }));
    check('1e Fill in on their paper says it is theirs to fill, with its way (a redline), and marks nothing on the paper', !!said && !T1e.head && !T1e.on && T1e.lines === 0, JSON.stringify({ said, T1e }));
    await openFill('MK-0405');
    await shot(page, '8-owed-first-1440x780');

    /* 2 their paper's notice period: never asked, never written (the reading of our standard is pinned in 4, on our paper) */
    const N = await page.evaluate(() => ({ row: !!document.querySelector('#pd-og tr[data-pd-og-row="up_notice_period"]'), box: !!document.querySelector('#pd-og [data-blankf="up_notice_period"]'),
      field: ((getContract('MK-0405').fields || {}).up_notice_period) || null }));
    check('2a their paper\'s notice period is not asked: no row, no box, nothing on the record', !N.row && !N.box && !N.field, JSON.stringify(N));
    check('2b nor is its start date offered anything', !G.rows.some(r => r.k === 'up_start_date'));
    await page.evaluate(() => window.flushSaves && flushSaves()).catch(() => {});
    const rec = await W.admin.json('/api/contracts/MK-0405');
    check('2d nothing of their spaces is written on the server', !!rec && !((rec.fields || {}).up_notice_period) && ((rec.fields || {}).up_carrier_address === 'Satamakatu 4, Helsinki'), JSON.stringify(rec && rec.fields));

    /* 3 the answered ones are Key terms' lines, folded */
    /* RE-POINTED 21 Oct 2026 (THE MIDDLE, owner): Key terms is one line under the grid; its table (the rows it draws) stands in the middle when pressed */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the new look's Dossier draws no Key terms line; the
       answered ones are still Key terms' lines (pdKtFacts), its table not opened in the middle by the save (its opener,
       pdKtMid, is pressed by the "key terms" door and Key terms' own doors) */
    /* RE-POINTED 26 Nov 2026 (owner, #1035): their paper's spaces are no facts of ours, so the answered line held is the
       counterparty's (a record fact answered on this draft); the form is put away first, as Save did before */
    await page.evaluate(() => { if (pdFormShows()) pdFormClose(); });
    await until(() => !!document.querySelector('#ig-dock [data-pd2-card]'), null, 6000);
    const fold = await page.evaluate(() => { const c = pdContract(); return c && document.querySelector('#ig-dock [data-pd2-card]') ? { open: !!document.querySelector('[data-pd-mid-kt]'), cp: pdKtFacts(c).some(f => f.key === 'counterparty' && /Baltic Freight/.test(String(f.html || '') + ' ' + String(f.value || ''))) } : null; });
    check('3a the answered ones are Key terms\' lines, one line under the grid', !!fold && !fold.open && fold.cp, JSON.stringify(fold));

    /* 6 the three screens */
    for (const [w, ht] of [[1440, 780], [1536, 730], [1366, 950]]) {
      await page.setViewportSize({ width: w, height: ht });
      await page.evaluate(() => pdFillOpen('MK-0405'));
      await page.waitForTimeout(500);
      const S = await page.evaluate(() => { const r = document.querySelector('#pd-og tr.pd-og-row:not(.is-saved)'); const b = r && r.getBoundingClientRect();
        return { inView: !!b && b.top >= 0 && b.bottom <= window.innerHeight, side: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
      check(`6 ${w}×${ht}: the first owed row in view, nothing sideways`, S.inView && S.side, JSON.stringify(S));
      await shot(page, `8-owed-first-${w}x${ht}`);
    }
    await page.setViewportSize({ width: 1440, height: 780 });

    /* 4 the company form */
    await openFill('MK-0410');
    /* RE-POINTED 26 Nov 2026 (owner, #1035): OUR STANDARD AS THE READING IN THE BOX, held on our own paper's question —
       the company form's notice period (owed, a paper question like the upload's space was) */
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every
       blank in the wording is then filled only on the paper"): the notice period is no row of the form; Fill in on the
       paper offers our position for it, said as ours (not as Jambo's reading), and nothing is put in until it is pressed */
    const N4f = await page.evaluate(() => ({ row: !!document.querySelector('#pd-og tr[data-pd-og-row="notice"]') }));
    await page.evaluate(() => { if (pdFormShows()) pdFormClose(); pdFillGo('MK-0410', 'notice'); });
    await until(() => pd2FillOn('MK-0410') && !!document.querySelector('#ig-dock .pd2-fp[data-pd2-fp-row="notice"]'), null, 8000);
    const N4 = await page.evaluate(() => { const r = document.querySelector('#ig-dock .pd2-fp[data-pd2-fp-row="notice"]'), u = r && r.querySelector('[data-pd2-fp-use]');
      return { on: pd2FillOn('MK-0410'), chip: ((u || {}).textContent || '').trim(), v: u ? u.getAttribute('data-pd2-fp-v') : null, kind: pdFillStdKind(getContract('MK-0410')),
        stored: ((getContract('MK-0410').templateForm || {}).values || {}).notice || '' }; });
    check('2c our paper\'s owed notice period: no row of the form; on the paper "Suggest: 90 days · our position for <the kind of contract>", nothing put in',
      !N4f.row && N4.on && !!N4.kind && N4.chip === `Suggest: 90 days · our position for ${N4.kind}` && N4.v === '90 days' && !N4.stored, JSON.stringify(Object.assign(N4f, N4)));
    await page.evaluate(() => { if (pd2FillOn('MK-0410')) pd2FillStop(); });
    /* RE-POINTED 28 Oct 2026 (Fill in the contract): "Fill the document" stays the Dossier's line; the form put away */
    await page.evaluate(() => { if (pdFormShows()) pdFormClose(); });
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): no "Still owed" card (#pd-needs); the line is looked
       for anywhere in the Dossier panel, and its press is guarded so a missing door reports */
    await until(() => !!document.querySelector('#ig-dock [data-pd-gl="docfill"]'), null, 4000);
    const D = await page.evaluate(() => (document.querySelector('#ig-dock [data-pd-gl="docfill"]') || {}).innerText || '');
    check('4a Still owed: "3 answers are on the paper as you typed them, not yet in the wording." · Fill the document',
      /^3 answers are on the paper as you typed them, not yet in the wording\.\s+Fill the document$/.test(D.trim()), D);
    const P4 = await page.evaluate(() => { const cv = document.getElementById('ig-canvas'); const amber = getComputedStyle(document.documentElement).getPropertyValue('--st-amber-bg').trim();
      const probe = document.createElement('i'); probe.style.background = amber; document.body.appendChild(probe); const want = getComputedStyle(probe).backgroundColor; probe.remove();
      const blank = cv.querySelector('.hati-field[data-field-key="notice"]'), done = [...cv.querySelectorAll('.hati-field-done[data-field-key]')];
      return { blank: blank ? getComputedStyle(blank).backgroundColor === want : null,
        pend: done.map(x => x.getAttribute('data-field-key') + ':' + getComputedStyle(x).textDecorationStyle + ':' + getComputedStyle(x).textDecorationLine).sort() }; });
    check('4d the paper: an owed blank amber; the three typed answers underlined, dotted', P4.blank === true && P4.pend.join('|') === 'carrier:dotted:underline|lane:dotted:underline|route:dotted:underline', JSON.stringify(P4));
    const docDoor = await page.$('#ig-dock [data-pd-og-docfill]');
    if (docDoor) await docDoor.click();
    const filled = !!docDoor && await until(() => { const c = getContract('MK-0410'); return !tplFormPending(c) && /Road/.test(c.redlineText || '') && !document.querySelector('#ig-dock [data-pd-og-docfill]'); }, null, 20000);
    check('4c pressed: the wording carries them, and the line goes from Still owed', !!filled);
    for (const [w, ht] of [[1440, 780], [1536, 730], [1366, 950]]) {
      await page.setViewportSize({ width: w, height: ht }); await page.waitForTimeout(350);
      await shot(page, `8-owed-first-company-${w}x${ht}`);
    }
    /* 8 and 9, as an admin, who is named on the private stream */
    const pa = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
    pa.on('pageerror', e => errors.push(e.message));
    const untilA = async (fn, arg, ms = 8000) => { let v; const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { v = await pa.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await pa.waitForTimeout(120); } return v; };
    await pa.goto(h.base + '/', { waitUntil: 'networkidle' });
    await pa.fill('#li-email', 'admin@example.co.ke'); await pa.fill('#li-pass', 'adminpassword1'); await pa.click('#li-go');
    await untilA(() => window.state && state.contracts && state.contracts.some(c => c.id === 'MK-0407'), null, 20000);
    await pa.keyboard.press('Escape').catch(() => {});
    const openA = async id => { await pa.evaluate(async i => { const c = getContract(i); if (c._light && window.ensureFull) await ensureFull(c); setView('dashboard'); pdOpenOnHome(i, 'copilot'); }, id);
      await untilA(i => window.intel && intel.paper && intel.paper.id === i && !!document.getElementById('ig-canvas'), id, 15000);
      await pa.evaluate(i => pdFillOpen(i), id);
      await untilA(i => !!document.querySelector(`#pd-og[data-pd-og-for="${i}"]`), id, 10000); await pa.waitForTimeout(500); };
    await openA('MK-0406');
    const N8 = await pa.evaluate(() => { const t = el => (el ? el.innerText : '').replace(/\s+/g, ' ').trim();
      const r = k => document.querySelector(`#pd-og tr[data-pd-og-row="${k}"]`);
      /* RE-POINTED 23 Oct 2026 (Spine): "Confirm N read" stands on the Fill in stage's line */
      /* RE-POINTED 24 Oct 2026 (Round 4, owner's "mix"): "Confirm N read" is the Next card's one act; a read fact carries
         its § inside its field ("read §5"), a fact still asked keeps its § and the passage under it */
      /* RE-POINTED 28 Oct 2026 (Fill in the contract): "Confirm N read" went; the form's one Save stores the readings */
      /* RE-POINTED 16 Nov 2026 (#762): the form stands in THE MIDDLE (.pd2-fm-mid) */
      const allB = document.querySelector(':is(#ig-dock, .pd2-fm-mid) .pd-fm [data-pd-fm-save]');
      return { head: t(allB), all: !!allB,
        rows: ['ndaDir', 'ndaEnds'].map(k => ({ k, chip: t(r(k) && r(k).querySelector('.pd-og-cl')), at: t(r(k) && r(k).querySelector('.pd-og-at')), q: t(r(k) && r(k).querySelector('q')), cls: r(k) && r(k).className,
          box: k === 'ndaDir' ? (r(k).querySelector('[data-pd-og-nda="dir"]') || {}).value : (r(k).querySelector('[data-pd-og-nda="ends"]') || {}).value })) }; });
    /* RE-POINTED 22 Oct 2026 (the Checklist): "Confirm N read" in the head, the count of readings on its hover */
    check('8a an NDA: the form\'s one Save stores the readings', /^Save$/.test(N8.head) && N8.all, N8.head);
    /* the wording counts secrecy from the agreement's end, which this record does not hold yet: quoted, the day asked (amber) */
    /* RE-POINTED 28 Oct 2026 (Fill in the contract, as drawn): where each came from stands UNDER its box — a read one's
       "✦ Found by Jambo · §5 …" too, not inside the field */
    check('8b each fact "§5" under its box, the asked one\'s passage quoted; who keeps it secret read into its box, the day asked where the end is not on the record', N8.rows[0].chip === '§5' && N8.rows[1].chip === '§5' && N8.rows[1].q.length > 10
      && /is-read/.test(N8.rows[0].cls) && N8.rows[0].box === 'mutual' && /is-amb/.test(N8.rows[1].cls) && !N8.rows[1].box, JSON.stringify(N8.rows));
    await shot(pa, '8-owed-first-nda-1440x780');
    await pa.click(':is(#ig-dock, .pd2-fm-mid) .pd-fm [data-pd-fm-save]');
    const conf = await untilA(() => { const c = getContract('MK-0406'); return c.nda && c.nda.dir === 'mutual' && !document.querySelector('#pd-og.is-form') ? c.nda : null; }, null, 6000);
    check('8c Save stores the reading through the facts\' own writer, and the panel is back on the Dossier', !!conf && conf.dir === 'mutual', JSON.stringify(conf));
    await openA('MK-0407');
    /* RE-POINTED 28 Oct 2026 (Fill in the contract): the pay row is the form's; the Dossier's own lines after it is put away */
    const pay9 = await pa.evaluate(() => { const v = document.querySelector('#pd-og tr[data-pd-og-row="value"]');
      return { pay: !!(v && v.querySelector('[data-pd-og-pay]')), payWord: ((v && v.querySelector('.pd-og-f b')) || {}).textContent || '' }; });
    await pa.evaluate(() => { if (pdFormShows()) pdFormClose(); });
    await untilA(() => !!document.getElementById('pd-glance'), null, 6000);
    const P9raw = await pa.evaluate(() => { const t = el => (el ? el.innerText : '').replace(/\s+/g, ' ').trim();
      const v = document.querySelector('#pd-og tr[data-pd-og-row="value"]');
      /* RE-POINTED 17 Nov 2026 (#762): the new Dossier says it among its facts ("Who may open", data-pd2-fact="private") */
      return { priv: t(document.querySelector('#pd-glance [data-pd-ds-card="private"], #pd-glance [data-pd2-fact="private"]')), pay: !!(v && v.querySelector('[data-pd-og-pay]')), payWord: t(v && v.querySelector('.pd-og-f b')),
        wait: t(document.querySelector('#pd-glance [data-pd-ds-card="read"] .pd-gl-h')), cost: (document.querySelector('#pd-glance [data-pd-ds-read]') || {}).title || '', door: ((document.querySelector('#pd-glance [data-pd2-plan-read]') || document.querySelector('#pd-glance [data-pd-ds-read]') || {}).textContent || '').trim() }; });
    const P9 = Object.assign(P9raw, pay9);
    check('9a a private stream: the Dossier says who may open it', P9.priv.length > 0 && /Private|private/.test(P9.priv), P9.priv);
    check('9b base pay owed: its row reads as pay, its door Edit pay', P9.pay && /pay/i.test(P9.payWord), JSON.stringify(P9));
    /* RE-POINTED 22 Oct 2026 (the Checklist): the brief's own row carries the press, "Read" */
    /* RE-POINTED (owner, 8 Nov 2026: "remove all information related to jambo calls"): no cost is said */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the press is the Dossier card's "Read it" link */
    /* RE-POINTED 24 Nov 2026 (owner, "build as drawn": the arrived card's read is "Read without a plan", or "Read" once a plan stands) */
    check('9c What Jambo read waits for the press, no cost said', /^Read( it| without a plan)?$/.test(P9.door) && !/\bcalls?\b|\bfree\b|costs? nothing/i.test(P9.cost + ' ' + P9.wait), JSON.stringify(P9));
    /* 10 nothing of Jambo sits over the grid.
       RE-POINTED 21 Oct 2026 (Chambers, the owner picked it by name; it
       reverses "JAMBO, ALIVE", 16 Oct): the perch is gone (jamboPerchMount,
       .jb-perch, .jb-bird deleted), so the claim is held as its absence — no
       perched bird, and the dock wears no perch class, at the top of the
       Dossier and at its foot */
    const perchClear = () => pa.evaluate(() => { const dock = document.getElementById('ig-dock');
      return { glance: !!document.getElementById('pd-glance'), birds: document.querySelectorAll('.jb-perch, .jb-bird').length,
        perched: !!dock && (dock.classList.contains('jb-perched') || dock.classList.contains('jb-perched-ask')) }; });
    for (const [w, ht] of [[1440, 780], [1536, 730], [1366, 950]]) {
      await pa.setViewportSize({ width: w, height: ht }); await pa.waitForTimeout(400);
      const top = await perchClear();
      await pa.evaluate(() => { let e = document.getElementById('pd-glance'); while (e && e !== document.body){ if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)){ e.scrollTop = e.scrollHeight; break; } e = e.parentElement; } });
      await pa.waitForTimeout(250);
      const bot = await perchClear();
      const clear = x => x.glance && x.birds === 0 && !x.perched;
      check(`10 ${w}×${ht}: no perched Jambo sits over the Dossier (the perch is gone), at its top and at its foot`, clear(top) && clear(bot), JSON.stringify({ top, bot }));
      await shot(pa, `8-owed-first-private-${w}x${ht}`);
    }
    await pa.setViewportSize({ width: 1440, height: 780 }); await pa.waitForTimeout(300);
    /* 11 no face: the size is the paper's own, above the sheet */
    const Z = await pa.evaluate(() => { const vis = el => !!(el && el.getClientRects().length && getComputedStyle(el).display !== 'none');
      const strip = document.getElementById('ig-strip'), line = strip && strip.querySelector('.ig-zc-line'), row = document.querySelector('#ig-paper-scroll > .paper-zc-row');
      return { line: vis(line), row: vis(row) }; });
    check('11 no face beside the paper: the size is the paper\'s own, above the sheet', !Z.line && Z.row, JSON.stringify(Z));
  } catch (e) { check('the stage ran to the end', false, e && e.stack); }
  finally {
    check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
    await browser.close(); await h.stop();
    console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
    process.exit(failures ? 1 : 0);
  }
})();
