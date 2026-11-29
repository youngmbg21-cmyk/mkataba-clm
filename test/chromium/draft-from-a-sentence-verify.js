/* DRAFT FROM A SENTENCE — driven where the reader stands
   ======================================================
   Owner-asked 9 Sep 2026: "start on 1. But I need this to be an option and
   not the default when you click on draft template."

   WHY THIS FILE EXISTS AND f270 IS NOT ENOUGH. f270 can ask what the reading
   returns and what the route answers; it cannot ask the four things that
   decide whether this works at all:
     · is the new row VISIBLE PIXELS in the menu, and is the first row still
       first and still the ordinary picker (the owner's own condition);
     · does a REAL press open the sentence screen;
     · does the fill screen ARRIVE PRE-FILLED — which is the whole feature,
       and is a value painted into an input rather than a fact in a variable;
     · does pressing Create through it make an ordinary contract.
   Every one of those is a journey, and jsdom lays nothing out.

   THE ANSWER IS SCRIPTED THROUGH THE REAL SERVER PATH, never staged as
   markup: the browser posts to /api/ai/draft, the route shapes the answer and
   drops what the chosen template does not ask for, and the screen reads what
   comes back. That is the path a customer takes.

   Screenshots land in test/chromium/shots/draft-from-a-sentence/.
   Run: node test/chromium/draft-from-a-sentence-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, startScriptedAi, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = path.join(__dirname, 'shots', 'draft-from-a-sentence');
fs.mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (ok, what, detail) => {
  console.log((ok ? '  ok  ' : '  FAIL') + ' — ' + what + (detail ? ` [${detail}]` : ''));
  if (!ok) failures++;
};

/* On screen, not merely in the markup — f180's rule. */
const visible = (page, sel) => page.evaluate(s => {
  const el = document.querySelector(s);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  for (let n = el; n && n !== document.body; n = n.parentElement){
    const st = getComputedStyle(n);
    if (st.display === 'none' || st.visibility === 'hidden' || n.hidden) return false;
  }
  return true;
}, sel);

const tool = input => [{ type: 'tool_use', id: 'tu_draft', name: 'draft_from_sentence', input }];

/* EVERY DRIVEN HALF IS GUARDED, so a build WITHOUT this feature reports its
   failures rather than timing out on a control that is not there. A probe
   that throws proves nothing — the file's own founding rule, and this one is
   run against the parent commit before it is trusted. */
async function press(page, sel, what){
  const there = await page.$(sel);
  if (!there){ check(false, what + ' — the control is not on the page', sel); return false; }
  await page.click(sel);
  return true;
}

(async () => {
  const ai = await startScriptedAi();
  const h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  await page.goto(h.base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.fill('#li-email', 'admin@example.co.ke');
  await page.fill('#li-pass', 'adminpassword1');
  await page.click('#li-go');
  await page.waitForTimeout(2400);

  /* ============ 1. THE + BUTTON — ONE SCREEN, EVERY DOOR ON IT ============
     RE-POINTED 21 Sep 2026: the four-row menu is retired for the New agreement
     pop-up (Young: "you have not implemented pop ups like this"). What this
     section pinned survives: "Draft from a template" is still the first thing
     a reader meets — the paper is on the screen — and the sentence box is an
     OPTION beside it, never the default: nothing is asked of Copilot until
     the reader types and presses Find. */
  await page.evaluate(() => window.setView('register'));
  await page.waitForTimeout(900);
  await page.evaluate(() => window.openNewMenu(document.querySelector('[data-page-new]')));
  await page.waitForTimeout(500);
  /* 23 Sep 2026: the button opens two doors first (openNewDoors); this presses Draft from HaTi. */
  await page.click('[data-nd-door="draft"]').catch(() => {});
  await page.waitForTimeout(700);

  const menu = await page.evaluate(() => {
    const root = document.getElementById('na-root');
    return { popup: !!root, menuOpen: !document.getElementById('new-menu').classList.contains('hidden'),
      pick: !!document.getElementById('wz-pick'), say: !!document.getElementById('dr-say'),
      doors: document.querySelectorAll('[data-wz-tid],[data-wz-lib],[data-wz-mine]').length,
      upload: !!document.getElementById('na-upload'), imp: !!document.getElementById('na-import'),
      offer: !!document.getElementById('dr-found') };
  });
  check(menu.popup && !menu.menuOpen, '1a the + button opens the pop-up, not a menu', JSON.stringify(menu));
  check(menu.pick && menu.doors >= 4, '1b the template picker is ON the screen — the first thing a reader meets', `${menu.doors} doors`);
  check(menu.say, '1c the sentence box reads beside it');
  check(await visible(page, '#dr-say'), '1d and it is visible pixels, not markup behind something');
  /* REVERSED 23 Sep 2026 (Young: "remove the Upload it link") — upload is a door in front of this screen (openNewDoors). */
  /* REVERSED 12 Oct 2026 (the Search list): import left this screen too — it has its own door on the rail. */
  check(!menu.upload && !menu.imp, '1e no second door to upload or import on this screen');
  await page.screenshot({ path: path.join(OUT, 'menu.png') });

  /* ============ 2. THE SENTENCE BOX ============ */
  const screen = await page.evaluate(() => ({
    say: !!document.getElementById('dr-say'),
    read: (b => !!b && !b.disabled)(document.getElementById('dr-read') || document.getElementById('na-reask')),
    pick: !!document.getElementById('wz-pick'),
    offer: !!document.getElementById('dr-found'),
  }));
  check(screen.say, '2a a sentence box, not a menu');
  check(screen.read, '2b with a key on the server, the read button is drawn live');
  check(screen.pick, '2c the ordinary picker is on the same screen');
  check(!screen.offer, '2d and nothing is recommended before anything is asked');
  check(await visible(page, '#dr-say'), '2e the box is on screen');
  await page.screenshot({ path: path.join(OUT, 'sentence.png') });

  /* THE CANDIDATES ARE THIS WORKSPACE'S OWN PAPER. Read off the live page
     rather than assumed: the whole safety of the feature is that a model
     never writes a clause, it picks one of these. */
  const cands = await page.evaluate(() => (window.draftCandidates
    ? window.draftCandidates() : []).map(c => ({ kind: c.kind, id: c.id, n: c.fields.length })));
  check(cands.length >= 10 && cands.every(c => c.kind === 'builtin' || c.kind === 'mine' || c.kind === 'lib'),
    '2f every candidate is a template this workspace already has', `${cands.length} offered`);
  check(cands.some(c => c.id === 'RM' && c.n > 0),
    '2g and each carries its own questions', JSON.stringify(cands.find(c => c.id === 'RM') || null));

  /* ============ 3. READING IT ============ */
  ai.reset();
  ai.script(tool({ templateId: 'RM', why: 'You described a supply agreement, which is what this template drafts.',
    fields: [{ key: 'counterparty', value: 'Nandi Dairy' },
             { key: 'payDays', value: '45' },
             { key: 'governingLaw', value: 'Kenya' }] }));
  if (screen.say) await page.fill('#dr-say', "Two-year supply agreement with Nandi Dairy, 45-day payment, 90 days' notice");
  /* RE-POINTED 28 Nov 2026 (f1280, owner's pick "one press fills the form"): the green "Let Jambo fill the form" (#dr-read)
     and the recommendation card's "Use this template" (#dr-go) are gone from the one sheet — the box's arrow (#na-reask) is the
     ONE press: it matches the words at once (the closest paper lit, its rows quoting the words), then asks Jambo once to fill
     the empty boxes, each answer in an editable box. The old screen keeps #dr-read; either is pressed where it stands. */
  const readSel = (await page.$('#dr-read')) ? '#dr-read' : '#na-reask';
  await press(page, readSel, '3 read it');
  await page.waitForTimeout(3500);
  const oneSheet = readSel === '#na-reask';

  const offer = oneSheet ? await page.evaluate(() => {
    const root = document.getElementById('na-root'), lit = document.querySelector('[data-wz-tid].on, [data-wz-lib].on, [data-wz-mine].on');
    const row = [...document.querySelectorAll('#na-root .na-kt-r')].find(r => /other company|counterparty/i.test(r.textContent));
    return { picked: !!(root && root.classList.contains('is-picked')), name: (document.getElementById('na-card-name') || lit || {}).textContent || '',
      said: (document.getElementById('na-jb-say') || {}).textContent || '', jbRows: document.querySelectorAll('#na-root .is-jb').length, cpFrom: row ? ((row.querySelector('.na-src') || {}).textContent || '') : '',
      cpBox: (document.getElementById('wz-counterparty') || {}).value || '' };
  }) : null;
  const offerOld = oneSheet ? null : await page.evaluate(() => {
    const f = document.getElementById('dr-found');
    return f ? { name: (document.getElementById('dr-name') || {}).textContent || '',
      filled: (document.getElementById('dr-filled') || {}).textContent || '',
      go: !!document.getElementById('dr-go'), text: f.textContent } : null;
  });
  if (oneSheet){
    check(!!offer && offer.picked, '3a the one press picks the closest paper', JSON.stringify(offer));
    check(offer && /Raw Material Supply/i.test(offer.name), '3b it names the paper it picked', offer && offer.name);
    /* Jambo fills ONLY empty boxes: what the sentence already said stays the sentence's, quoted as "your words" */
    check(offer && /your words/i.test(offer.cpFrom) && offer.cpBox === 'Nandi Dairy', '3c Jambo fills only the empty boxes: what the words said stays theirs', offer && JSON.stringify({ from: offer.cpFrom, jbRows: offer.jbRows }));
    check(offer && /Nandi Dairy/.test(offer.cpFrom), '3d each row quotes the words it came from', offer && offer.cpFrom);
    check(offer && offer.cpBox === 'Nandi Dairy', '3e the value sits in an editable box, never only printed', offer && offer.cpBox);
  } else {
    const offer2 = offerOld;
    check(!!offer2, '3a Jambo comes back with a recommendation');
    check(offer2 && /Raw Material Supply/i.test(offer2.name), '3b it names the template it picked', offer2 && offer2.name);
    check(offer2 && /supply agreement/i.test(offer2.text), '3c and says why, in the reader\'s own terms');
    check(offer2 && /Counterparty/i.test(offer2.filled) && /Payment terms/i.test(offer2.filled), '3d it names the questions the sentence answered', offer2 && offer2.filled);
    check(offer2 && !/Nandi Dairy/.test(offer2.text), '3e and never prints their values on this screen', offer2 && offer2.text.slice(0, 120));
  }
  check(ai.calls.length === 1, '3f one press, one call to the model', String(ai.calls.length));
  await page.screenshot({ path: path.join(OUT, 'offer.png') });

  /* ============ 4. THE FILL SCREEN ARRIVES PRE-FILLED ============ */
  /* THE WHOLE FEATURE, and the one claim only a browser can make: a value
     PAINTED into an input a person can see and overtype. */
  if (!oneSheet) await press(page, '#dr-go', '4 use this template');
  await page.waitForTimeout(900);
  const fill = await page.evaluate(() => {
    const v = id => { const el = document.getElementById(id); return el ? el.value : null; };
    return { cp: v('wz-counterparty'), pay: v('wz-payDays'), val: v('wz-value'),
      /* The pop-up's card hosts the template's own form and presses its
         Create from the foot (21 Sep 2026). */
      create: !!(document.getElementById('wz-create') || document.getElementById('na-create')),
      say: !!document.getElementById('dr-say'),
      lit: !!document.querySelector('[data-wz-tid="RM"].on'),
      /* A key the template does not declare must have reached no box at all. */
      stray: !!document.getElementById('wz-governingLaw') };
  });
  check(fill.create, '4a it lands in the template fill form that already exists');
  check(fill.say && fill.lit, '4b on the same screen — the chosen paper lights and the box stays', JSON.stringify({ say: fill.say, lit: fill.lit }));
  check(fill.cp === 'Nandi Dairy', '4c the counterparty arrives filled in', String(fill.cp));
  check(fill.pay === '45', '4d and so does the payment window it read', String(fill.pay));
  check(fill.val === '', '4e what the sentence did not say arrives blank', String(fill.val));
  check(!fill.stray, '4f a key this template does not ask for reached no box');
  check(await visible(page, '#wz-counterparty'), '4g the filled box is on screen, not in a variable');
  await page.screenshot({ path: path.join(OUT, 'prefilled.png') });

  /* THE VALUES ARE EDITABLE — the reader confirms rather than accepts. */
  if (await page.$('#wz-counterparty')) await page.fill('#wz-counterparty', 'Nandi Dairy Cooperative Ltd');
  const edited = await page.evaluate(() => (document.getElementById('wz-counterparty') || {}).value || null);
  check(edited === 'Nandi Dairy Cooperative Ltd', '4h every value can be overtyped', edited);

  /* ============ 5. AND IT CREATES AN ORDINARY CONTRACT ============ */
  const before = await page.evaluate(() => (window.state.contracts || []).length);
  /* the one sheet's Create waits for a stream (owner, 21 Oct 2026): the first stream is chosen, as a person would */
  await page.evaluate(() => { const b = document.querySelector('#na-root [data-na-stream]'); if (b){ b.click(); return; }
    const sel = window.naStreamBox && naStreamBox(document.getElementById('na-form')); if (sel){ const o = [...sel.options].find(x => x.value && x.value !== '__new__'); if (o){ sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } } });
  await page.waitForTimeout(500);
  await press(page, (await page.$('#wz-create')) ? '#wz-create' : '#na-create', '5 create the draft');
  await page.waitForTimeout(2000);
  const made = await page.evaluate(() => {
    const c = (window.state.contracts || [])[0] || null;
    return c ? { n: window.state.contracts.length, id: c.id, cp: c.counterparty,
      tpl: c.template, status: c.status, audit: (c.audit || []).map(a => a.action),
      pay: (c.metadata || {}).paymentTerms || (c.fields || {}).payDays || '' } : null;
  });
  check(made && made.n === before + 1, '5a one contract, created', made && `${before} → ${made.n}`);
  check(made && made.template !== null && made.tpl === 'RM',
    '5b from the template Jambo picked', made && String(made.tpl));
  check(made && made.cp === 'Nandi Dairy Cooperative Ltd',
    '5c carrying what the reader confirmed, not what the model first said', made && made.cp);
  check(made && made.status === 'Draft', '5d as an ordinary draft', made && made.status);
  check(made && made.audit.some(a => /creat/i.test(a)),
    '5e with the ordinary creation audit line', made && made.audit.join(', '));
  await page.screenshot({ path: path.join(OUT, 'created.png') });

  /* ============ 6. NOTHING FITS ============ */
  /* An honest "nothing here matches" is a better answer than a template the
     reader then has to undo — and it must create nothing. */
  await page.evaluate(() => window.setView('register'));
  await page.waitForTimeout(700);
  const had = await page.evaluate(() => (window.state.contracts || []).length);
  ai.reset();
  ai.script(tool({ templateId: '', why: '', fields: [] }));
  await page.evaluate(() => window.openDraftFromSentence && window.openDraftFromSentence());
  await page.waitForTimeout(500);
  if (await page.$('#dr-say')) await page.fill('#dr-say', 'A shareholders agreement for a new joint venture');
  await press(page, (await page.$('#dr-read')) ? '#dr-read' : '#na-reask', '6 read it');
  await page.waitForTimeout(3000);
  const none = await page.evaluate(() => ({
    note: (document.getElementById('dr-note') || {}).textContent || '',
    offer: !!document.getElementById('dr-found'),
    /* The way forward is the picker itself, on the same screen (21 Sep 2026). */
    pick: !!document.getElementById('wz-pick') && document.querySelectorAll('[data-wz-tid]').length > 0,
    n: (window.state.contracts || []).length }));
  /* RE-POINTED 28 Nov 2026 (f1280): on the one sheet nothing fitting = no paper picked and Jambo's line saying so */
  const noneSheet = await page.evaluate(() => ({ picked: !!document.querySelector('#na-root.is-picked'), said: (document.getElementById('na-jb-say') || {}).textContent || '' }));
  check(!none.offer && (/fit|match/i.test(none.note) || !noneSheet.picked),
    '6a it says nothing fits rather than stretching to the nearest', (none.note || noneSheet.said).slice(0, 90));
  check(none.pick, '6b the way forward is still on the same screen');
  check(none.n === had, '6c and nothing was created', `${had} → ${none.n}`);
  await page.screenshot({ path: path.join(OUT, 'nothing-fits.png') });

  /* ============ 7. THE WAY BACK IS A DOOR ON THE SAME SCREEN ============
     RE-POINTED 21 Sep 2026: there is no "pick a template myself" press any
     more because the picker never left the screen — pressing a chip after a
     refusal lights it and its questions arrive in the card. */
  const back = await page.evaluate(async () => {
    const chip = document.querySelector('[data-wz-tid="ND"]'); if (!chip) return { chip: false };
    chip.click(); await new Promise(r => setTimeout(r, 400));
    return { chip: true, on: chip.classList.contains('on'), name: (document.getElementById('na-card-name') || {}).textContent || '',
      boxes: document.querySelectorAll('#na-form input,#na-form select').length, say: !!document.getElementById('dr-say') };
  });
  check(back.chip && back.on && /NDA|Non-Disclosure/i.test(back.name) && back.boxes > 0 && back.say,
    '7a picking a template after a refusal lights it and draws its questions, with the box still there', JSON.stringify(back));

  console.log('');
  console.log(failures ? `${failures} check(s) FAILED` : 'all checks passed');
  console.log('screenshots → test/chromium/shots/draft-from-a-sentence');
  await browser.close();
  await h.stop();
  await ai.stop();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
