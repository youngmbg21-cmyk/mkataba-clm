/* Chromium verification: EVERY CONTRACT CAN BE FILLED FROM THE COLUMN
   ============================================================
   Young, 17 September 2026, over two screenshots of two contracts side by
   side: *"In image 3 and 4 there is also an issue where some fields need to be
   filled from the contract and some can be filled on the right hand side. All
   contracts should have the possibility to fill in from the right hand side
   panel like in image 4."*

   Image 4 is a contract from a LIBRARY template, which carries a declared
   field list and has had its own right-hand panel since it shipped. Image 3 is
   a contract from a BUILT-IN template, whose blanks live in the paper and were
   typable in exactly one place.

   NO NODE TEST CAN SEE ANY OF THIS. jsdom resolves no layout, so a panel that
   is drawn and one that is not are the same markup to it, and "the contract
   did not move" is a pixel measurement or it is nothing. So this file opens
   the real room in a real browser and measures:

     · the panel is DRAWN, beside the paper, on a built-in template's contract
     · every blank the page carries has a box in it, grouped by the clause it
       sits in, and the counter agrees with the page
     · typing in the panel moves THE PAPER, and typing on the paper moves the
       panel — two doors, one act, measured in both directions
     · the record's own fields go through the page's own handler, so the
       register's value really moves
     · THE CONTRACT DOES NOT MOVE A PIXEL — the first line of the wording sits
       where it sat before the panel existed (refusal 3, measured)
     · a contract carrying a declared field list still gets the OTHER panel,
       and never both

   GUARDED, so a build without the feature REPORTS its failures rather than
   timing out on a selector that will never appear.

   Run: node test/chromium/blanks-panel-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, ckOpenRowOf } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const pause = ms => new Promise(r => setTimeout(r, ms));
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

const signIn = async (page, base, email, pass) => {
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.fill('#li-email', email);
  await page.fill('#li-pass', pass);
  await page.click('#li-go');
  await page.waitForTimeout(2400);
};

/* ---- THE DRIVEN HALVES ARE GUARDED ----
   Run against the commit before this work the panel is not drawn at all, and
   a bare page.fill on a box that will never appear sits there for thirty
   seconds and then takes the file down with a stack — so the other thirteen
   claims are never reported and nobody can see WHICH of them are new. Every
   press below goes through this, and a missing control is a failed claim with
   its reason on it. THE RULE THIS FILE IS OBEYING: a build without the feature
   REPORTS its failures rather than timing out. */
/* RE-POINTED 20 Oct 2026 (the Legora way): a blank still owed is answered on
   its row of the Dossier's grid (#pd-og) and Confirmed; one already answered
   on its Key terms line (#pd-kt), opened by Change and closed by Done — as a
   person would. The key is read off the old selector the checks name. */
/* RE-POINTED 21 Oct 2026 (THE MIDDLE, owner): Key terms is one line in the
   Dossier and its table stands in the middle — pressed, then the line's
   Change; after Done "‹ Paper" brings the paper back, as a person would */
const typeInto = async (page, sel, value, ev) => {
  const k = (/data-blankf="([^"]+)"/.exec(sel) || [])[1]; if (!k) return false;
  /* RE-POINTED 28 Oct 2026 (Fill in the contract): a box still owed stands in the form; not up, its door opens it */
  await page.evaluate(k => { if (document.querySelector(`#pd-og tr:not(.is-saved) :is([data-blankf="${k}"],[data-kt="${k}"])`)) return;
    const c = window.intel && intel.paper ? getContract(intel.paper.id) : null;
    if (c && pdFormRows(c).some(f => String(f.key) === k)) pdFillOpen(c.id, { key: k }); }, k);
  await page.waitForFunction(k => !!document.querySelector(`#pd-og tr:not(.is-saved) :is([data-blankf="${k}"],[data-kt="${k}"])`)
    || !pdFormRows(getContract(intel.paper.id)).some(f => String(f.key) === k), k, { timeout: 3000 }).catch(() => {});
  const where = await page.evaluate(k => {
    if (document.querySelector(`#pd-og tr:not(.is-saved) :is([data-blankf="${k}"],[data-kt="${k}"])`)) return 'og';
    const c = window.intel && intel.paper ? getContract(intel.paper.id) : null; if (!c) return null;
    if (!pdKtFacts(c).some(f => f.key === k)) return null;
    /* RE-POINTED 28 Oct 2026 (Fill in the contract): Key terms is a line of the Dossier, the form's way back */
    if (typeof pdFormShows === 'function' && pdFormShows()) pdFormClose();
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the new look's Dossier card draws no Key terms
       line; Key terms in the middle is opened by its one opener pdKtMid (the line's own press) */
    const line = document.querySelector('#ig-dock [data-pd-kt-mid] > summary'); if (line) line.click(); else if (window.pdKtMid) pdKtMid(c.id);
    const r = document.querySelector(`[data-pd-mid-kt] #pd-kt tr[data-pd-og-row="${k}"]`); if (!r) return null;
    const b = r.querySelector('[data-pd-kt-change]'); if (b) b.click(); return 'kt'; }, k);
  if (!where) return false;
  await page.waitForTimeout(400);
  const box = `${where === 'og' ? '#pd-og' : '#pd-kt'} :is([data-blankf="${k}"],[data-kt="${k}"])`;
  if (!(await page.$(box))) return false;
  await ckOpenRowOf(page, box);
  await page.fill(box, value);
  await page.dispatchEvent(box, 'input');
  await page.dispatchEvent(box, ev);
  /* RE-POINTED 24 Oct 2026 (Round 4, owner's "mix"): the grid's rows carry no Confirm of their own; ONE Save stands under them */
  /* RE-POINTED 28 Oct 2026 (owner picked "Fill in the contract"): an owed box stands in the form; Enter stores its row
     through its own writer (pdOgConfirm) and the form stays up, the row ticked */
  if (where === 'og' && !(await page.isVisible(`#pd-og [data-pd-og-ok="${k}"]`).catch(() => false))) await page.press(box, 'Enter').catch(() => {});
  else await page.click(where === 'og' ? `#pd-og [data-pd-og-ok="${k}"]` : `#pd-kt [data-pd-kt-done="${k}"]`).catch(() => {});
  if (where === 'kt') await page.click('#ig-dock [data-pd-mid-back]').catch(() => {});
  await page.waitForTimeout(700);
  return true;
};

/* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): a space of the paper is
   no row of the form; its line is Fill in on the paper's walk (pdFillGo → pd2FillStart), each space a row in the panel
   (.pd2-fp[data-pd2-fp-row]) and a box on the paper. Started by its one door, read, and put away with nothing typed. */
const fillWalk = async (page, id) => {
  await page.evaluate(x => { if (typeof pdFillGo === 'function') pdFillGo(x); }, id);
  await page.waitForFunction(x => pd2FillOn(x) && !!document.querySelector('#ig-dock .pd2-fp[data-pd2-fp-row]'), id, { timeout: 6000 }).catch(() => {});
  const w = await page.evaluate(x => ({ on: pd2FillOn(x), keys: [...document.querySelectorAll('#ig-dock .pd2-fp[data-pd2-fp-row]')].map(r => r.getAttribute('data-pd2-fp-row'))
      .filter(k => k.indexOf('sg:') !== 0),   /* the signature lines' rows are the signers', not spaces of the wording */
    boxes: [...new Set([...document.querySelectorAll('#ig-canvas :is(input, select)[data-pd2-bl]')].map(b => b.getAttribute('data-pd2-bl')))] }), id);
  /* RE-POINTED 28 Nov 2026 (owner, 26 Nov 2026: "its bar's one button is Exit", pd2FillExit): the walk is put away by
     the bar's Exit, as a person would; nothing typed, so no question is asked (one asked is reported in w.exit) */
  const exitBtn = await page.$('[data-pd2-fill-exit]');
  if (exitBtn) await exitBtn.click().catch(() => {}); else await page.evaluate(x => { if (pd2FillOn(x)) pd2FillExit(); }, id);
  await page.waitForFunction(x => !pd2FillOn(x) && !document.querySelector('#ig-canvas [data-pd2-bl]'), id, { timeout: 4000 }).catch(() => {});
  w.exit = { bar: !!exitBtn, asked: !!(await page.$('#modal-root [data-pd2-fl-save]')), still: await page.evaluate(x => pd2FillOn(x), id) };
  return w;
};
/* and a space answered there: typed in its box on the paper, saved through Fill in's own Exit question */
const fillOnPaper = async (page, id, k, value) => {
  await page.evaluate(([x, key]) => { if (typeof pdFillGo === 'function') pdFillGo(x, key); }, [id, k]);
  const box = `#ig-canvas input[data-pd2-bl="${k}"]`;
  if (!(await page.waitForSelector(box, { timeout: 6000 }).catch(() => null))) return false;
  await page.fill(box, value);
  await page.click('[data-pd2-fill-exit]').catch(() => {});
  if (await page.waitForSelector('#modal-root [data-pd2-fl-save]', { timeout: 4000 }).catch(() => null)) await page.click('#modal-root [data-pd2-fl-save]');
  return page.waitForFunction(x => !pd2FillOn(x) && !document.querySelector('#ig-canvas [data-pd2-bl]'), id, { timeout: 6000 }).then(() => true, () => false);
};

/* RE-POINTED 12 Oct 2026: the fill form lives on the contract room's Details
   tab (#pd-fill, owner: "paper on the left and the entry fields on the
   right"), beside the room's paper (#ig-canvas, read-only answers). */
/* RE-POINTED 14 Oct 2026 (the one-page Home plan, stage 5): the room's
   Details tab is gone; the same form is Jambo's Fill in face (#pd-fill)
   beside Home's paper (#ig-canvas), the door roomGoTab(c,'details') opens. */
/* RE-POINTED 20 Oct 2026 (the Legora way): the same door lands on the Dossier's grid beside Home's paper */
const openRoom = async (page, id) => {
  for (let t0 = Date.now(); Date.now() - t0 < 10000;) {
    /* RE-POINTED 28 Oct 2026 (Fill in the contract): the door lands on the form of the owed facts, else the Dossier */
    if (await page.evaluate(x => state.view === 'dashboard' && !!document.querySelector('#ig-canvas')
      && !!document.querySelector(`#ig-dock :is(#pd-og.is-form[data-pd-og-for="${x}"], #pd-glance[data-pd-glance-for="${x}"])`) && !!(window.intel && intel.paper && intel.paper.id === x), id)) break;
    await page.evaluate(x => { roomGoTab(getContract(x), 'details'); }, id);
    await page.waitForTimeout(400);
  }
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the details door lands on the Dossier card; the
     form of the contract's details (#pd-og.is-form) is opened by its own door, pdFillOpen, and stands in THE MIDDLE
     where the paper was ([data-pd-mid^="form:"]) — opened here as the Dossier's Details line does */
  if (!(await page.evaluate(() => !!document.querySelector('#pd-og.is-form')))){
    await page.evaluate(x => { if (window.pdFillOpen) pdFillOpen(x, {}); }, id);
    await page.waitForFunction(() => !!document.querySelector('#pd-og.is-form'), null, { timeout: 4000 }).catch(() => {});
  }
  await page.waitForFunction(() => !!document.querySelector('#pd-og, #pd-kt'), null, { timeout: 2500 }).catch(() => {});
  await page.waitForTimeout(300);
};

/* WHAT IS PAINTED, read off the rendered page and never off the source. */
const PANEL = () => {
  /* RE-POINTED 20 Oct 2026 (the Legora way): the form is the Dossier's grid
     (the owed, each with its box) and its Key terms (the answered, each a line) */
  /* RE-POINTED 21 Oct 2026 (THE MIDDLE): with the paper in front Key terms' rows are not drawn
     in the Dossier; read the rows its table draws in the middle (the one builder, pdKtRowsHtml) */
  const og = document.getElementById('pd-og');
  const kt = document.getElementById('pd-kt') || (() => { const ci = window.intel && intel.paper ? getContract(intel.paper.id) : null;
    if (!ci || typeof pdKtRowsHtml !== 'function') return null; const t = document.createElement('tbody'); t.innerHTML = pdKtRowsHtml(ci, pdKtFacts(ci)); return t; })();
  /* RE-POINTED 23 Oct 2026 (Marquee): the Dossier's holder takes no box of its own (its parts stand in order in the
     panel), so the panel is measured by its Needs you list */
  /* RE-POINTED 23 Oct 2026 (Spine): Needs you takes no box either now (its rows stand under their stages); the panel
     is measured by the Fill in stage's own line */
  /* RE-POINTED 24 Oct 2026 (Round 4, owner's "mix"): the stages are one line across; the Fill stage's mark on it */
  const dock = document.querySelector('#ig-dock .ds-ln-st[data-ds-focus="fill"]') || document.querySelector('#ig-dock .ds-sp-st[data-ds-sp="fill"]') || document.querySelector('#ig-dock');
  if (!og && !kt) return { there: false };
  const r = dock.getBoundingClientRect();
  /* RE-POINTED 28 Oct 2026 (Fill in the contract): a row answered in the form stays drawn, ticked — it is not owed */
  const owedRows = og ? [...og.querySelectorAll('tr[data-pd-og-row]:not(.is-saved):not(.is-typed)')].filter(x => !['signers', 'stream', 'people'].includes(x.getAttribute('data-pd-og-row'))) : [];
  const ktRows = kt ? [...kt.querySelectorAll('tr[data-pd-og-row]')] : [];
  const gridBoxes = og ? [...og.querySelectorAll('tr:not(.is-saved) [data-blankf]')] : [];
  const boxes = gridBoxes.map(b => ({ key: b.getAttribute('data-blankf'), label: ((b.closest('tr').querySelector('.pd-og-f b') || {}).textContent || '').trim(),
    value: b.value, w: Math.round(b.getBoundingClientRect().width), folded: false }))
    .concat(ktRows.filter(x => x.getAttribute('data-pd-og-kind') === 'blank').map(x => ({ key: x.getAttribute('data-pd-og-row'),
      label: ((x.querySelector('.pd-og-f b') || {}).textContent || '').trim(), value: ((x.querySelector('.pd-kt-v') || {}).textContent || '').trim(), w: 0, folded: true })));
  const paper = document.getElementById('ig-canvas');
  const pr = paper ? paper.getBoundingClientRect() : null;
  const firstInk = paper ? (() => { const p = paper.querySelector('p'); return p ? Math.round(p.getBoundingClientRect().top) : null; })() : null;
  const c = (window.intel && intel.paper && window.getContract) ? getContract(intel.paper.id) : null;
  let left = null; try { left = c ? detailsOf(c).left : null; } catch (_){ left = null; }
  const keys = owedRows.map(x => x.getAttribute('data-pd-og-row')).concat(ktRows.map(x => x.getAttribute('data-pd-og-row')));
  return {
    there: true,
    drawn: r.width > 2 && r.height > 2,
    x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width),
    boxes, keys,
    count: String(owedRows.length), left,
    owed: boxes.filter(b => !b.folded).map(b => b.value),
    done: boxes.filter(b => b.folded).map(b => b.value),
    libraryForm: !!(og && og.querySelector('[data-tplf]')) && !gridBoxes.length,
    /* the form's owed rows as drawn: their kind and what their box holds; the paper's own boxes in it; the deal's details owed */
    formRows: owedRows.map(x => ({ k: x.getAttribute('data-pd-og-row'), kind: x.getAttribute('data-pd-og-kind'),
      v: ((x.querySelector(':is(input:not([type=checkbox]), select, textarea)') || {}).value || '') })),
    formPaper: og ? og.querySelectorAll('[data-blankf], [data-tplf]').length : 0,
    leftRec: (() => { try { return c ? detailsOf(c).items.filter(x => x.open && (x.kind === 'kt' || x.kind === 'nda')).length : null; } catch (_){ return null; } })(),
    paperX: pr ? Math.round(pr.left) : null,
    paperW: pr ? Math.round(pr.width) : null,
    firstInk,
    paperBlanks: paper ? paper.querySelectorAll('[data-field],[data-sync]').length : 0,
    paperKeys: paper ? [...new Set([...paper.querySelectorAll('[data-field],[data-sync]')].map(e => e.getAttribute('data-field') || e.getAttribute('data-sync')))] : [],
  };
};

const CONTRACT = (id, over) => Object.assign({
  id, name: 'Packaging Supply Agreement', counterparty: '', counterpartyEmail: '',
  party: 'Highland Corporate Ltd', folder: 'proc', status: 'Draft',
  value: 0, template: 'PK', valueType: 'estimated', fields: {},
  comments: [], rounds: [], versions: [], signatures: [], metadata: {},
  compliance: { consent: false }, audit: [],
}, over || {});

(async () => {
  const h = await startHati();
  const W = await seedWorkspace(h);
  /* FIXTURE RE-STATED 3 Dec 2026 (the owner's fix brief of 2 Dec 2026, #2 — MAP-HISTORY "THE FIX BRIEF FROM USER
     TESTING": "the built-in templates' N()/M() helpers wrote their example numbers as values"): on a DRAFT a template's
     example figure is only a hint now (keepEg in js/views/contract.js), so the five numbers this paper used to draw as
     answered (payDays 30, forecastWeeks 8, safetyDays 14, inspectDays 10, replaceDays 14) were open spaces and the
     "answered blanks fold under Key terms" half of this file had nothing to measure. They are stated here as a person's
     answers on the record (c.fields), the same figures the paper drew before, so every claim below measures what it
     always did: answered spaces under Key terms, changed there, moving the paper and the record; packType and
     deliveryTerm stay the open ones. */
  const built = CONTRACT('MK-BF1', { fields: { payDays: 30, forecastWeeks: 8, safetyDays: 14, inspectDays: 10, replaceDays: 14 } });
  /* The other shape: a contract carrying a DECLARED field list, which is
     image 4's. Its wording is stored, so it has no blanks in the paper. */
  /* RE-POINTED 28 Nov 2026 (the form keeps the deal's details; the paper's spaces are filled on the paper): its wording is
     written by templateFormDocHtml, the writer POST /contracts uses, so its declared fields stand on the paper as spaces
     (a hand-typed "{{company}}" in plain text is no paper the product writes) */
  const form1 = { templateId: 'T1', templateName: 'Corporate Professional Services', versionNumber: 1,
    fields: [{ fieldKey: 'company', label: 'Company Name', fieldType: 'text', required: true },
      { fieldKey: 'provider', label: 'Provider Name', fieldType: 'text', required: true }],
    values: {},
    blocks: [{ blockType: 'heading', content: 'Corporate Professional Services Agreement', orderIndex: 0 },
      { blockType: 'field_group', content: 'Between {{company}} and {{provider}}.', orderIndex: 1 }] };
  const lib = CONTRACT('MK-BF2', {
    name: 'Corporate Professional Services Agreement', template: null, format: 'rich',
    redlineText: require('../../js/templateform.js').templateFormDocHtml(form1),
    templateForm: form1,
  });
  /* ---- A COMPANY STANDARD WITH ONE FIELD ANSWERED AND ONE NOT (Young
     reported it 20 Sep 2026: "whenever I click on any entry field, whether
     filled in or not, it should take me to the section in the contract") ----
     Its wording is built by templateFormDocHtml, the SAME function POST
     /contracts calls, so what is measured here is the paper the product really
     writes rather than a hand-typed stand-in. `format:'rich'` because that is
     what a real one carries — without it the whole body renders escaped as
     plain text and every claim below would be measuring the fixture. */
  const TF = require('../../js/templateform.js');
  const form2 = {
    templateId: 'T2', templateName: 'Services', versionNumber: 1,
    fields: [{ fieldKey: 'company', label: 'Company Name', fieldType: 'text', required: true },
      { fieldKey: 'provider', label: 'Provider Name', fieldType: 'text', required: true }],
    values: { company: 'Highland Corporate Ltd' },
    blocks: [{ blockType: 'heading', content: 'Services Agreement', orderIndex: 0 },
      { blockType: 'fixed_text', content: 'Recitals. ' + 'Padding sentence. '.repeat(120), orderIndex: 1 },
      { blockType: 'heading', content: 'Parties', orderIndex: 2 },
      { blockType: 'field_group', content: 'Between {{company}} and {{provider}}.', orderIndex: 3 }],
  };
  const filled = CONTRACT('MK-BF3', { name: 'Services Agreement', template: null,
    status: 'Under Review', format: 'rich', templateForm: form2,
    redlineText: TF.templateFormDocHtml(form2) });
  for (const c of [built, lib, filled])
    await W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });

  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await signIn(page, h.base, 'admin@example.co.ke', 'adminpassword1');

    /* ============ 1. THE PANEL IS DRAWN, BESIDE THE PAPER ============ */
    await openRoom(page, built.id);
    const p = await page.evaluate(PANEL);
    check('1a the slot is on the page at all', p.there, p.there ? 'yes' : '#pd-og / #pd-kt missing');
    check('1b the panel is DRAWN on a built-in template\'s contract', p.drawn,
      p.there ? p.w + 'px wide' : 'not drawn');
    check('1c and it is beside the paper, not over it', p.drawn && p.paperX != null && p.x > p.paperX + p.paperW - 40,
      `panel x ${p.x}, paper ends ${p.paperX + p.paperW}`);

    /* ============ 2. EVERY BLANK THE PAGE CARRIES HAS A BOX ============ */
    /* RE-POINTED 20 Oct 2026: every blank the paper draws has its line — a grid row while owed, a Key terms line once answered */
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): a detail of the record is the
       form's row, an answered one Key terms' line, and every other space a row of Fill in's walk on the paper */
    const walk2 = await fillWalk(page, built.id);
    check('2a every blank the paper draws has its line in the panel', p.paperKeys.length > 0 && walk2.on && walk2.keys.length > 0
        && p.paperKeys.every(k => p.keys.includes(k) || walk2.keys.includes(k)) && walk2.keys.every(k => walk2.boxes.includes(k)),
      `paper ${p.paperKeys.join(',')} · panel ${p.keys.join(',')} · on the paper ${walk2.keys.join(',')}`);
    check('2b including the two this template declares nowhere',
      p.keys.includes('forecastWeeks') && p.keys.includes('safetyDays'),
      p.keys.join(', '));
    check('2c and the record\'s own two, so the column can answer them too',
      p.keys.includes('counterparty') && p.keys.includes('value'), p.keys.join(', '));
    /* RE-POINTED 11 Oct 2026: on Home's Overview tab the rows are not grouped
       by clause (owner picked the SAP way): the blanks still open come first,
       the answered ones fold under "Show N filled". */
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): the form's open rows are
       the deal's details, each an empty box; no space of the paper is a box in it; the answered blanks fold under Key terms */
    check('2d the open blanks are the grid\'s rows, the answered ones folded under Key terms',
      p.formRows.length > 0 && p.formRows.every(r => r.kind === 'kt' && !String(r.v).trim()) && p.formPaper === 0
        && p.done.length > 0 && p.done.every(v => String(v).trim()),
      `open ${JSON.stringify(p.formRows)} · paper boxes in the form ${p.formPaper} · folded [${p.done.join(',')}]`);
    /* RE-POINTED (21 Sep 2026): the counter reads "N of M" now. */
    /* RE-POINTED 28 Nov 2026 (the form keeps the deal's details): it asks exactly the deal's details owed */
    check('2e the grid asks exactly what is owed', Number(p.count) === p.leftRec && p.leftRec > 0, `${p.count} rows · ${p.leftRec} of the deal's details owed (${p.left} owed in all)`);

    /* ============ 3. TWO DOORS, ONE ACT — PANEL TO PAPER ============ */
    const drove = await typeInto(page, '#pd-fill [data-blankf="forecastWeeks"]', '11', 'change');
    const toPaper = drove ? await page.evaluate(() => ({
      paper: ((document.querySelector('#ig-canvas [data-field="forecastWeeks"]') || {}).textContent || '').trim(),
      record: (state.contracts.find(x => x.id === 'MK-BF1') || { fields: {} }).fields.forecastWeeks,
    })) : { paper: null, record: null };
    check('3a typing in the panel moves the paper', toPaper.paper === '11', 'paper reads ' + toPaper.paper);
    check('3b and the record, through the one act', String(toPaper.record) === '11', 'record reads ' + toPaper.record);
    /* MEASURED ON A BLANK THAT IS REALLY OPEN. Written first against
       forecastWeeks this check failed and the product was right: that blank
       carries the drafting's own default (`N('forecastWeeks',8)` draws 8), so
       it was never open and filling it could not move a counter of open
       blanks. packType is the one with nothing in it. */
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): the open blank is answered
       on the paper (Fill in), and what is owed (detailsOf, the Dossier's count) shortens by one */
    const left3 = (await page.evaluate(PANEL)).left;
    const droveOpen = await fillOnPaper(page, built.id, 'packType', 'PET preforms');
    if (droveOpen) await page.waitForFunction(() => ((document.querySelector('#ig-canvas [data-field="packType"]') || {}).textContent || '').trim() === 'PET preforms', null, { timeout: 4000 }).catch(() => {});
    const after3 = droveOpen ? await page.evaluate(() => { const c = getContract('MK-BF1');
      return { left: detailsOf(c).left, rec: (c.fields || {}).packType, paper: ((document.querySelector('#ig-canvas [data-field="packType"]') || {}).textContent || '').trim() }; }) : null;
    check('3c and the grid shortens when an OPEN blank is answered', !!after3 && after3.left === left3 - 1 && after3.rec === 'PET preforms' && after3.paper === 'PET preforms',
      left3 + ' → ' + JSON.stringify(after3));

    /* ============ 4. AND PAPER TO PANEL ============ */
    /* REVERSED 9 Oct 2026 (Young, the Paper and Counter review, change 5:
       "the Document tab is never edited"): the paper shows the answers and
       takes no typing; a press on a blank goes to its box in this panel. */
    await typeInto(page, '#pd-fill [data-blankf="payDays"]', '45', 'change');
    const toPanel = await page.evaluate(() => {
      const paper = document.querySelector('#ig-canvas [data-field="payDays"]');
      /* Home's paper is the read-only copy: the answer is a frozen word, and
         there is no box on it to type in at all. */
      return { paper: paper ? (paper.textContent || '').trim() : null,
        readOnly: !!paper && !document.querySelector('#ig-canvas input, #ig-canvas textarea'),
        record: (state.contracts.find(x => x.id === 'MK-BF1') || { fields: {} }).fields.payDays };
    });
    check('4a the paper shows the panel\'s answer, and takes no typing of its own', toPanel.paper === '45' && toPanel.readOnly,
      JSON.stringify(toPanel));
    check('4b and the record holds it once', toPanel.record === '45', 'record reads ' + toPanel.record);

    /* A RECORD FIELD GOES THROUGH THE PAGE'S OWN HANDLER, so the value the
       register reads really moves — the panel writes no record field itself. */
    await typeInto(page, '#pd-fill [data-blankf="counterparty"]', 'Juno LLC', 'change');
    const rec = await page.evaluate(() => {
      const c = state.contracts.find(x => x.id === 'MK-BF1') || {};
      return { cp: c.counterparty, fields: (c.fields || {}).counterparty };
    });
    check('4c a record field reaches the record, not c.fields', rec.cp === 'Juno LLC' && rec.fields === undefined,
      `counterparty ${rec.cp}, c.fields.counterparty ${rec.fields}`);

    /* ============ 5. THE CONTRACT DID NOT MOVE ============
       Refusal 3 is a NUMBER, so it is measured as one — and on the SAME paper
       with and without the panel, which is the only comparison that means
       anything. A first draft measured the OTHER contract's paper and read
       null: two papers are not a before and after. */
    const withPanel = await page.evaluate(PANEL);
    const without = await page.evaluate(() => {
      const host = document.querySelector('#ig-dock #pd-glance');
      const was = host ? host.style.display : null;
      if (host) host.style.display = 'none';
      const paper = document.getElementById('ig-canvas');
      const q = paper && paper.querySelector('p');
      const out = { firstInk: q ? Math.round(q.getBoundingClientRect().top) : null,
        paperW: paper ? Math.round(paper.getBoundingClientRect().width) : null };
      if (host) host.style.display = was;
      return out;
    });
    check('5a the first line of the wording sits where it sat without the panel',
      withPanel.firstInk != null && without.firstInk != null
        && Math.abs(withPanel.firstInk - without.firstInk) <= 2,
      `${without.firstInk} without → ${withPanel.firstInk} with`);
    check('5b and the paper is the same width', withPanel.paperW === without.paperW,
      `${without.paperW} → ${withPanel.paperW}`);

    /* ============ 6. ONE SLOT, NEVER BOTH PANELS ============ */
    await openRoom(page, lib.id);
    const l = await page.evaluate(PANEL);
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): the declared fields are no
       rows of the form; they are its own spaces on the paper, Fill in's walk */
    const walk6 = await fillWalk(page, lib.id);
    check('6a a declared field list still gets ITS panel', l.formPaper === 0 && walk6.on && JSON.stringify(walk6.keys) === JSON.stringify(['company', 'provider']),
      JSON.stringify({ formPaper: l.formPaper, walk: walk6 }));
    check('6b and never the other one as well', l.boxes.length === 0, l.boxes.length + ' blank boxes');

    /* ============ 9. THE CURSOR AND THE PAPER (Young ruled 17 Sep 2026,
       "Image 4 = as recommended") ============
       MEASURED with a REAL CLICK into a real box. The whole claim is about
       what a reader SEES when they put a cursor somewhere, and jsdom resolves
       no layout, so nothing in f329 could tell a lit word from an unlit one.
       Back on the contract that has ordinary blanks. */
    await openRoom(page, built.id);
    /* the boxes in sight: Fill in folds the answered ones under "Show N filled" */
    const boxes9 = [];
    /* every blank of this contract is answered by now: its box is its Key terms line's, opened by Change */
    /* RE-POINTED 21 Oct 2026 (THE MIDDLE): Key terms' line brings its table to the middle, then Change */
    await page.evaluate(() => { if (document.querySelector('#pd-og tr:not(.is-saved) [data-blankf]')) return;
      /* RE-POINTED 28 Oct 2026 (Fill in the contract): Key terms is a line of the Dossier, the form's way back */
      if (typeof pdFormShows === 'function' && pdFormShows()) pdFormClose();
      /* RE-POINTED 16 Nov 2026 (#762): no Key terms line on the new look's card — its opener pdKtMid */
      const line = document.querySelector('#ig-dock [data-pd-kt-mid] > summary'); if (!document.querySelector('[data-pd-mid-kt]')){ if (line) line.click(); else if (window.pdKtMid && window.intel && intel.paper) pdKtMid(intel.paper.id); }
      const rows = [...document.querySelectorAll('#pd-kt tr[data-pd-og-kind="blank"]')];
      const r = rows[rows.length - 1]; const b = r && r.querySelector('[data-pd-kt-change]'); if (b) b.click(); });
    await pause(500);
    for (const b of await page.$$('#pd-og [data-blankf], #pd-kt [data-blankf]')) if (await b.isVisible()) boxes9.push(b);
    if (!boxes9.length){
      for (const [n, what] of [['9a', 'a cursor in a box lights its word on the paper'],
        ['9b', 'exactly one word is lit'], ['9c', 'the contract does not move a pixel'],
        ['9d', 'leaving the box puts the light out'],
        ['9e', 'a cursor on the paper lights the box, and does not steal the caret']])
        check(n + ' ' + what, false, 'no panel box on this build');
    } else {
      /* ---- WHAT "THE CONTRACT DOES NOT MOVE" MEANS, AND WHAT IT DOES NOT
         (re-pointed 17 Sep 2026) ----
         The first draft measured the first paragraph's VIEWPORT top and called
         it unchanged. That conflated two different claims and the wrong one
         won: the paper must not RE-FLOW (the light is an outline and a wash,
         which cost no layout), but it absolutely must SCROLL — the owner's
         words, "the contract should move to where that field is". The old
         claim passed because a guard that was always false meant no scroll
         ever ran. So layout is measured INSIDE the document, where scrolling
         cannot reach it, and the scroll gets a claim of its own below. */
      const inkBefore9 = await page.evaluate(() => {
        const q = document.querySelector('#ig-canvas p');
        const paper = document.getElementById('ig-canvas');
        return q ? { top: q.offsetTop, w: Math.round(paper.getBoundingClientRect().width) } : null; });
      await boxes9[0].click(); await pause(250);
      const lit = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.is-fieldlit')];
        const onPaper = all.filter(e => e.closest('#ig-canvas'));
        const q = document.querySelector('#ig-canvas p');
        const cs = onPaper[0] ? getComputedStyle(onPaper[0]) : null;
        return { n: all.length, paper: onPaper.length,
          tag: onPaper[0] ? onPaper[0].tagName + '.' + onPaper[0].className : null,
          outline: cs ? cs.outlineWidth : null, z: onPaper[0] ? (onPaper[0].currentCSSZoom != null ? onPaper[0].currentCSSZoom : Number(window.rlDocZoomFactor ? rlDocZoomFactor() : 1)) : null, ostyle: cs ? cs.outlineStyle : null, greenBg: (() => { const e = document.createElement('i'); e.style.background = 'var(--st-green-bg)'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; })(),
          ocolor: cs ? cs.outlineColor : null, bg: cs ? cs.backgroundColor : null,
          ink: q ? { top: q.offsetTop,
            w: Math.round(document.getElementById('ig-canvas').getBoundingClientRect().width) } : null };
      });
      check('9a a cursor in a box lights its word on the paper',
        lit.paper === 1, JSON.stringify(lit));
      /* ---- AND THE RING IS REALLY PAINTED ----
         The first draft of this check asked only whether the class was ON the
         element, and it passed while the ring was not drawn at all: the
         paper's blanks carry `.field`, which states outline:none at the same
         one-class weight and later in the sheet, so the computed style read
         `none` while the source read `2px solid`. A class is not a pixel. */
      /* RE-POINTED 25 Nov 2026 (owner: "100% is what 90% was" — the paper is drawn at the zoom times RL_ZOOM_BASE 0.9):
         the ring is the rule's 2px drawn at the paper's own zoom, snapped to whole screen pixels as the browser paints
         an outline (never under one), so its computed width is max(1, floor(2·z)) / z — at 100% one pixel, 1.111px */
      const ringWant = lit.z > 0 ? Math.max(1, Math.floor(2 * lit.z + 1e-6)) / lit.z : 2;
      check('9a2 the ring is PAINTED, not just the class applied',
        lit.ostyle === 'solid' && Math.abs(parseFloat(lit.outline) - ringWant) < 0.02, `${lit.outline} ${lit.ostyle} ${lit.ocolor} · zoom ${lit.z} · want ${ringWant.toFixed(3)}px`);
      /* THE GREEN IS THE TOKEN'S (re-pointed 20 Sep 2026 when the redesign
         order moved --st-green-bg to the reference's #DFF2E7): resolved on the
         page and compared as a relation, never a number typed here. */
      check('9a3 and the wash is the product\'s own "this just arrived" green',
        lit.bg === lit.greenBg, `${lit.bg} vs --st-green-bg ${lit.greenBg}`);
      check('9b exactly one word is lit — a reader tabbing down leaves no trail',
        lit.n === 1, 'lit ' + lit.n);
      check('9c THE CONTRACT DOES NOT RE-FLOW BY A PIXEL',
        inkBefore9 != null && lit.ink != null && lit.ink.top === inkBefore9.top
          && lit.ink.w === inkBefore9.w,
        `${JSON.stringify(inkBefore9)} → ${JSON.stringify(lit.ink)}`);
      /* LEAVING PUTS IT OUT. */
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await pause(250);
      /* IT ASKS THAT SOMETHING WAS LIT FIRST. "The light goes out" is satisfied
         by a build that never lights anything, which is a description. */
      const out9 = await page.evaluate(() => document.querySelectorAll('.is-fieldlit').length);
      check('9d leaving the box puts the light out',
        lit.n === 1 && out9 === 0, `${lit.n} lit → ${out9}`);
      /* ---- AND THE PAPER GOES THERE (Young reported it 17 Sep 2026: "when I
         am filling in the field or when my cursor is in the field, the
         contract should move to where that field is") ----
         Driven on the LAST box, which is furthest down the wording — the fault
         only shows on a field that is not already on screen. MEASURED before
         the fix: doc-scroll's scrollTop stayed 0 for a field 781px down. */
      const low9 = await page.evaluate(() => {
        const sc = document.getElementById('ig-paper-scroll');
        if (sc) sc.scrollTop = 0;
        if (document.activeElement) document.activeElement.blur();
        const boxes = [...document.querySelectorAll('#pd-og [data-blankf], #pd-kt [data-blankf]')];
        const last = boxes[boxes.length - 1];
        const fold = last && last.closest('details'); if (fold) fold.open = true;
        return { key: last ? last.getAttribute('data-blankf') : null,
          doc: sc ? sc.scrollTop : null,
          shell: (document.getElementById('content-scroll') || {}).scrollTop, win: window.scrollY };
      });
      if (!low9.key){
        check('9f a cursor in a field low on the paper scrolls the contract to it', false, 'no box');
      } else {
        await ckOpenRowOf(page, `:is(#pd-og, #pd-kt) [data-blankf="${low9.key}"]`); await page.click(`:is(#pd-og, #pd-kt) [data-blankf="${low9.key}"]`); await pause(500);
        const moved9 = await page.evaluate(() => {
          const sc = document.getElementById('ig-paper-scroll');
          const lit = document.querySelector('#ig-canvas .is-fieldlit');
          const r = lit ? lit.getBoundingClientRect() : null;
          const s = sc ? sc.getBoundingClientRect() : null;
          return { doc: sc ? sc.scrollTop : null,
            shell: (document.getElementById('content-scroll') || {}).scrollTop, win: window.scrollY,
            inView: r && s ? (r.top >= s.top && r.bottom <= s.bottom) : null };
        });
        check('9f a cursor in a field low on the paper scrolls the contract to it',
          moved9.doc > low9.doc, `${low9.doc} → ${moved9.doc}`);
        check('9f2 and the word is on screen when it gets there',
          moved9.inView === true, String(moved9.inView));
        /* IT SCROLLS THE PAPER'S OWN SCROLLER AND NOTHING ELSE. */
        check('9f3 the shell and the window stay exactly where they were',
          moved9.shell === low9.shell && moved9.win === low9.win,
          `shell ${low9.shell}→${moved9.shell} · window ${low9.win}→${moved9.win}`);
      }

      /* AND THE OTHER WAY ROUND. The paper's own input takes the caret and the
         PANEL lights — the caret must not be taken back off the paper. */
      /* RE-POINTED 11 Oct 2026: Home's paper carries the answers as frozen
         words that keep their key; a press on one takes the caret to its box,
         opening the "Show N filled" fold where the box sits in it. */
      const pin = await page.$('#ig-canvas [data-field="payDays"]');
      if (!pin){
        check('9e a press on a blank on the paper opens Fill in there (no panel box, no middle page)',
          false, 'no blank on this paper');
      } else {
        /* RE-POINTED 21 Oct 2026 (THE MIDDLE): "‹ Paper" first, so the paper is in front to be pressed */
        await page.evaluate(() => { if (typeof pdMidClose === 'function') pdMidClose();
          if (document.activeElement) document.activeElement.blur(); });
        await pin.scrollIntoViewIfNeeded(); await pin.click(); await pause(250);
        const back = await page.evaluate(() => {
          const a = document.activeElement;
          return { box: a && a.getAttribute ? a.getAttribute('data-blankf') : null,
            caretOnPaper: !!(a && a.closest && a.closest('#ig-canvas')),
            caretInPanel: !!(a && a.closest && a.closest('#pd-og, #pd-kt')) && a.getAttribute('data-blankf') === 'payDays' };
        });
        /* RE-POINTED 13 Nov 2026 (f1042; owner: "they can never be filled in unless you are on dossier and press on
           fill in the contract"): a press on the paper's blank opens nothing and takes the caret nowhere */
        const opened = await page.evaluate(() => ({ mid: typeof pdMidUp === 'function' && pdMidUp(),
          filling: typeof pd2FillOn === 'function' && !!(window.intel && intel.paper) && pd2FillOn(intel.paper.id) }));
        /* RE-POINTED 26 Nov 2026 (owner: "fill in by just placing my cursor on the paper"; f1244): the press opens Fill in on
           the paper, never the panel's box nor a middle page */
        check('9e a press on a blank on the paper opens Fill in there (no panel box, no middle page)',
          back.caretInPanel === false && !opened.mid && opened.filling, JSON.stringify(Object.assign(back, opened)));
      }
    }

    /* ============ 7. AND IT STOPS WHEN TYPING IS OVER ============ */
    await page.evaluate(() => {
      const c = state.contracts.find(x => x.id === 'MK-BF1');
      c.status = 'Under Review';
      setView('contracts');
    });
    await openRoom(page, built.id);
    const sealed = await page.evaluate(PANEL);
    check('7a out of Draft the panel is not drawn', !sealed.drawn || sealed.boxes.length === 0,
      sealed.boxes.length + ' boxes');

    /* ═══ 10 · AN ANSWERED FIELD IS STILL A FIELD ═══
       MEASURED at the parent: the paper carried a key for the EMPTY blank and
       nothing at all for the answered one, so the link pointed at half the
       form's boxes and was silent on the rest. */
    await openRoom(page, filled.id);
    const cs = await page.evaluate(() => {
      /* RE-POINTED 20 Oct 2026: the owed question is a grid row with its box, the answered one a Key terms line */
      const canvas = document.getElementById('ig-canvas');
      const c = (window.formHeldContract && formHeldContract(null)) || getContract(intel.paper.id);
      /* RE-POINTED 21 Oct 2026 (THE MIDDLE): Key terms' rows are the ones its table draws in the middle (pdKtRowsHtml) */
      const ktT = document.createElement('tbody'); ktT.innerHTML = (typeof pdKtRowsHtml === 'function' && c) ? pdKtRowsHtml(c, pdKtFacts(c)) : '';
      const keysOf = [...document.querySelectorAll('#pd-og tr:not(.is-saved)[data-pd-og-kind="tplf"]'), ...ktT.querySelectorAll('tr[data-pd-og-kind="tplf"]')].map(r => r.getAttribute('data-pd-og-row'));
      const out = keysOf.map(key => ({ key, peer: !!(key && window.contractFieldPeer && contractFieldPeer(key, 'paper')) }));
      const done = canvas ? canvas.querySelector('span.hati-field-done[data-field-key]') : null;
      const blank = canvas ? canvas.querySelector('span.hati-field[data-field-key]') : null;
      const near = done && done.parentElement ? done.parentElement : null;
      const g = el => el ? getComputedStyle(el) : null;
      const dg = g(done), pg = g(near);
      return { boxes: out, formTplf: document.querySelectorAll('#pd-og [data-tplf]').length,
        keyed: canvas ? canvas.querySelectorAll('[data-field-key]').length : 0,
        doneText: done ? (done.textContent || '').trim() : null,
        blankText: blank ? (blank.textContent || '').trim() : null,
        /* THE ANSWERED TERM IS PAINTED AS PART OF ITS SENTENCE, never as a gap. */
        sameInk: !!(dg && pg && dg.color === pg.color),
        noBox: !!(dg && (dg.backgroundColor === 'rgba(0, 0, 0, 0)' || dg.backgroundColor === 'transparent')),
        blankBoxed: !!(g(blank) && g(blank).backgroundColor !== 'rgba(0, 0, 0, 0)') };
    });
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every blank in the wording is then filled only on the paper, after negotiation"): the answered field is its
       Key terms line, the owed one a space of Fill in's walk on the paper; neither is a row of the form */
    const walk10 = await fillWalk(page, filled.id);
    /* A WAIT ASKS FOR THE STATE, BOUNDED: Fill in put away, the paper drawn again (igPaperRefresh), then each walked space's
       word is looked for; a word still missing reports what the paper holds instead (its keyed spans, Fill in's boxes left) */
    await page.waitForFunction(keys => keys.every(key => !!(window.contractFieldPeer && contractFieldPeer(key, 'paper'))), walk10.keys, { timeout: 4000 }).catch(() => {});
    const peers10 = await page.evaluate(keys => keys.map(key => ({ key, peer: !!(window.contractFieldPeer && contractFieldPeer(key, 'paper')) })), walk10.keys);
    const paper10 = await page.evaluate(x => { const cv = document.getElementById('ig-canvas');
      return { fillOn: typeof pd2FillOn === 'function' ? pd2FillOn(x) : null, canvas: !!cv, formPaper: (typeof formPaperEl === 'function' && formPaperEl()) ? formPaperEl().id : null,
        keyed: cv ? [...cv.querySelectorAll('[data-field],[data-sync],[data-field-key],[data-upblank]')].map(e => e.tagName + '.' + (e.getAttribute('data-field-key') || e.getAttribute('data-field') || e.getAttribute('data-sync') || e.getAttribute('data-upblank')) + ':' + String(e.textContent || '').trim().slice(0, 20)) : [],
        bl: cv ? [...cv.querySelectorAll('[data-pd2-bl]')].map(e => e.tagName + ':' + e.getAttribute('data-pd2-bl')) : [],
        was: cv ? [...cv.querySelectorAll('[data-pd2-was]')].map(e => e.tagName + ':' + String(e.textContent || '').trim().slice(0, 20) + ':' + [...e.attributes].map(a => a.name).join('|')) : [] }; }, filled.id);
    cs.boxes = cs.boxes.concat(peers10.filter(b => !cs.boxes.some(x => x.key === b.key)));
    check('10a GATE — the form draws a box for each field',
      cs.boxes.length === 2 && cs.formTplf === 0 && JSON.stringify(walk10.keys) === JSON.stringify(['provider']), cs.boxes.map(b => b.key).join(',') + ' · form ' + cs.formTplf + ' · on the paper ' + walk10.keys.join(','));
    check('10b the ANSWERED field has its word on the paper',
      cs.doneText === 'Highland Corporate Ltd', String(cs.doneText));
    check('10c CONTROL — and the unanswered one still has its blank',
      cs.blankText === 'Provider Name', String(cs.blankText));
    check('10d EVERY box finds its word, filled in or not',
      cs.boxes.length === 2 && cs.boxes.every(b => b.peer),
      cs.boxes.map(b => b.key + ':' + (b.peer ? 'found' : 'MISSING')).join(' · ') + (cs.boxes.every(b => b.peer) ? '' : ' · walk ' + JSON.stringify(walk10) + ' · paper ' + JSON.stringify(paper10)));
    check('10e an answered term is painted as part of its sentence, not as a gap',
      cs.sameInk && cs.noBox && cs.blankBoxed,
      `answered same ink ${cs.sameInk} · no box ${cs.noBox} · blank still boxed ${cs.blankBoxed}`);
    /* AND THE PRESS REALLY MOVES THE PAPER — the field paragraph is far down. */
    const jump = await page.evaluate(async () => {
      const s = document.getElementById('ig-paper-scroll');
      /* the ANSWERED one: its Key terms line opened by Change, its box in the hand */
      /* RE-POINTED 21 Oct 2026 (THE MIDDLE): Key terms' line brings its table to the middle, then Change */
      if (typeof pdFormShows === 'function' && pdFormShows()) pdFormClose();   /* RE-POINTED 28 Oct 2026: Key terms is the Dossier's line */
      /* RE-POINTED 16 Nov 2026 (#762): no Key terms line on the new look's card — its opener pdKtMid */
      const line = document.querySelector('#ig-dock [data-pd-kt-mid] > summary'); if (!document.querySelector('[data-pd-mid-kt]')){ if (line) line.click(); else if (window.pdKtMid && window.intel && intel.paper) pdKtMid(intel.paper.id); }
      const ch = document.querySelector('#pd-kt tr[data-pd-og-kind="tplf"] [data-pd-kt-change]'); if (ch) ch.click();
      await new Promise(r => setTimeout(r, 400));
      const b = document.querySelector('#pd-kt [data-tplf]');
      if (!s || !b) return null;
      s.scrollTop = 0;
      b.blur(); b.focus();
      await new Promise(r => setTimeout(r, 400));
      const el = document.querySelector('#ig-canvas .is-fieldlit');
      const sr = s.getBoundingClientRect(), er = el ? el.getBoundingClientRect() : null;
      return { top: s.scrollTop, range: s.scrollHeight - s.clientHeight, lit: !!el,
        inView: !!(er && er.top >= sr.top - 2 && er.bottom <= sr.bottom + 2) };
    });
    check('10f GATE — the paper is long enough to have somewhere to scroll',
      !!jump && jump.range > 100, jump ? 'range ' + jump.range : 'not measured');
    check('10g pressing the ANSWERED field takes the paper to its word',
      !!jump && jump.lit && jump.top > 0 && jump.inView,
      jump ? `scrolled to ${jump.top} · lit ${jump.lit} · in view ${jump.inView}` : 'not measured');

    check('8 no page errors anywhere in the journey', errors.length === 0, errors.join(' | '));
    await ctx.close();
  } finally {
    await browser.close();
    await h.stop();
  }
  const pass = results.filter(r => r.pass).length;
  console.log(`\n${pass}/${results.length} checks passed`);
  if (pass !== results.length) {
    console.log('FAILED:');
    results.filter(r => !r.pass).forEach(r => console.log('  - ' + r.name));
    process.exit(1);
  }
})().catch(e => { console.error(e); process.exit(1); });
