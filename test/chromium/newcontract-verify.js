/* Chromium verification: EVERY WAY OF MAKING A CONTRACT ASKS THE SAME THINGS.
   ============================================================
   Reported by the owner: creating from a HaTi standard template popped up a
   form asking who the contract is with, what it is worth and when it runs —
   and creating from a COMPANY standard template asked nothing at all. It
   created the contract and dropped you in the workspace with the counterparty,
   the value and the dates all empty.

   Those five facts are not template wording. They are the contract record: the
   register filters on the counterparty, the reports total the value, the
   calendar runs off the dates, and sharing and signing both need the email.
   Which template the document came from is no reason to ask or not ask.

   So this asserts, for every path that makes a contract from a template:
     1  the essentials form appears
     2  filling it in puts the answers ON the contract
     3  "Skip for now" still creates the draft, with the fields left empty —
        because somebody drafting for their own file may not know the
        counterparty yet, and refusing over it would be worse

   Run: node test/chromium/newcontract-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

const FORM = () => {
  const has = id => !!document.getElementById(id);
  return { open: has('ce-create'), skip: has('ce-skip'), cancel: has('ce-cancel'),
    fields: ['ce-counterparty', 'ce-cpemail', 'ce-value', 'ce-effDate', 'ce-expiry'].filter(has) };
};

/* RE-POINTED 22 Oct 2026 (the first-timer rounds, round 4 "He speaks"): a new draft's panel turns to
   Jambo's first words once; the reader's own ‹ back (the trail's .pd-back) returns it to the Dossier */
const pastFirstWords = async page => {
  const end = Date.now() + 8000;
  while (Date.now() < end){
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026): a paper not read yet stands beside its Plan tab ('plan') */
    const s = await page.evaluate(() => (typeof pdTab === 'function' && pdTab() === 'plan' && document.querySelector('#ig-dock .pd2-plan')) ? 'plan' : document.getElementById('pd-glance') ? 'cd' : document.querySelector('#ig-dock .jb-turn') ? 'jb' : '').catch(() => '');
    if (s === 'cd' || s === 'plan') return true;
    if (s === 'jb'){ await page.evaluate(() => { const b = (document.querySelector('#ig-dock [data-jb-door] .jb-door-back') || document.querySelector('#ig-dock .pd-trail .pd-back')); if (b) b.click(); }).catch(() => {}); }
    await new Promise(r => setTimeout(r, 120));
  }
  return false;
};
(async () => {
  const h = await startHati();
  const W = await seedWorkspace(h);

  /* A published company standard template — the path that asked nothing. */
  const t = await W.admin.json('/api/templates', { method: 'POST', body: {
    name: 'Master Services Agreement', category: 'sales', description: 'Company standard.' } });
  const tid = t.template.id;
  const vers = await W.admin.json(`/api/templates/${tid}`);
  const vid = (vers.versions && vers.versions[0] && vers.versions[0].id) || vers.template.latestVersionId;
  await W.admin.json(`/api/templates/${tid}/versions/${vid}`, { method: 'PUT', body: {
    blocks: [{ orderIndex: 0, blockType: 'heading', content: '1. Services' },
             { orderIndex: 1, blockType: 'fixed_text', content: '<p>The Supplier shall supply.</p>' }, { orderIndex: 2, blockType: 'signature_block', content: 'Company' } /* f1409: a place to sign */],
    fields: [] } });
  await W.admin.json(`/api/templates/${tid}/versions/${vid}/publish`, { method: 'POST', body: {} });

  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(h.base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.fill('#li-email', 'admin@example.co.ke');
  await page.fill('#li-pass', 'adminpassword1');
  await page.click('#li-go');
  await page.waitForTimeout(2400);

  /* ---------- 1. COMPANY STANDARD TEMPLATE — the reported gap ---------- */
  await page.evaluate(id => window.tplLibNewContract(id), tid);
  await page.waitForTimeout(700);
  let m = await page.evaluate(FORM);
  check('company standard template: the form appears at all',
    m.open, m.open ? `${m.fields.length} fields` : 'no form — this is the reported defect');
  check('company standard template: it asks all five essentials',
    m.fields.length === 5, m.fields.join(', '));
  check('company standard template: Skip is offered', m.skip);

  const before = await page.evaluate(() => window.state.contracts.length);
  await page.fill('#ce-counterparty', 'Naivas Supermarkets Ltd');
  await page.fill('#ce-cpemail', 'legal@naivas.co.ke');
  /* RE-POINTED (f1120, the one edit pop-up): the parties are the first step, term and money the second (Next) */
  await page.click('#ce-form [data-ce-next]').catch(() => {});
  await page.fill('#ce-value', '2500000');
  /* A pop-up's date wears HaTi's face (SAP pop-ups, 10 Oct 2026): the real box
     is kept, not drawn, as the value — written as the calendar writes it. */
  await page.evaluate(([a, b]) => { for (const [id, v] of [['ce-effDate', a], ['ce-expiry', b]]) { const i = document.getElementById(id); i.value = v;
    i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } }, ['2026-09-01', '2027-08-31']);
  /* WHO WE ARE AND WHICH SIDE (the owner's list, 27 Sep 2026): both asked on
     this form and both dropped by the create call, so the contract fell back
     to the workspace's own name. A subsidiary is typed over the prefill. */
  const askedParty = await page.evaluate(() => !!document.getElementById('ce-party') && !!document.getElementById('ce-side'));
  if (askedParty) {
    await page.click('#ce-form [data-ce-back]').catch(() => {});   // back to the parties (f1120)
    await page.fill('#ce-party', 'Highland Logistics (K) Ltd');
    await page.selectOption('#ce-side', 'supplier');
  }
  await page.click('#ce-create');
  await page.waitForTimeout(1800);
  const made = await page.evaluate(() => {
    const c = window.state.contracts[0];
    return c ? { id: c.id, cp: c.counterparty, em: c.counterpartyEmail, val: c.value,
      exp: c.expiry, eff: (c.fields || {}).effDate, n: window.state.contracts.length,
      party: c.party || null, ours: window.contractParty ? contractParty(c) : null,
      side: ((c.metadata || {}).category) || null } : null;
  });
  check('company standard template: the draft is created', made && made.n === before + 1, made ? made.id : 'none');
  check('company standard template: the counterparty lands on the contract',
    made && made.cp === 'Naivas Supermarkets Ltd', made && made.cp);
  check('company standard template: the email lands on the contract',
    made && made.em === 'legal@naivas.co.ke', made && made.em);
  check('company standard template: the value lands on the contract',
    made && Number(made.val) === 2500000, made && String(made.val));
  check('company standard template: the dates land on the contract',
    made && made.eff === '2026-09-01' && made.exp === '2027-08-31', made && `${made.eff} → ${made.exp}`);
  check('company standard template: GATE — the form asks who we are and which side', askedParty);
  check('company standard template: WHO WE ARE lands on the contract, and the contract names it',
    !!made && made.party === 'Highland Logistics (K) Ltd' && made.ours === 'Highland Logistics (K) Ltd',
    made && `party=${made.party} · contractParty=${made.ours}`);
  check('company standard template: WHICH SIDE OF THE MONEY lands on the contract',
    !!made && made.side === 'supplier', made && `category=${made.side}`);

  /* ---------- 2. SKIP still creates the draft ---------- */
  await page.evaluate(() => window.setView('templates'));
  await page.waitForTimeout(500);
  const beforeSkip = await page.evaluate(() => window.state.contracts.length);
  await page.evaluate(id => window.tplLibNewContract(id), tid);
  await page.waitForTimeout(700);
  await page.click('#ce-skip');
  await page.waitForTimeout(1800);
  const skipped = await page.evaluate(() => {
    const c = window.state.contracts[0];
    return { n: window.state.contracts.length, cp: c && c.counterparty, id: c && c.id };
  });
  check('Skip for now still creates the draft',
    skipped.n === beforeSkip + 1, `${beforeSkip} → ${skipped.n}`);
  check('Skip for now leaves the fields empty rather than inventing them',
    !skipped.cp, `counterparty="${skipped.cp}"`);

  /* ---------- 2b. A NEW DRAFT LANDS ON KEY TERMS ----------
     Asked for directly: drafting a contract should not drop you on the
     document, which is a template full of blanks you have not filled in — it
     should land on the terms those blanks are filled FROM. Read off the tab row
     the reader is actually looking at, not off the module's variable. */
  /* RE-POINTED 3 Dec 2026 (A NEW DRAFT OPENS STRAIGHT IN FILL IN, owner's yes to the flow 2 Dec 2026, round I: "The draft
     opens straight in Fill-in, showing only the missing blanks" — reverses 20 Oct's "lands on its Dossier, not on Fill in";
     and Jambo reads it by himself as it arrives, so the Plan tab is never first, owner 2 Dec 2026, decision 5): the draft,
     skipped with its details owed, lands beside its paper with Fill in open — on the paper's spaces (pd2FillOn) or, where the
     paper has none, the form of the details (the Fill in door's own fallback) — marked for its one read, never on the Plan
     tab. Asked for, bounded, before anything else is pressed; the state said on the FAIL line. */
  const landedOf = () => page.evaluate(id => { const pid = window.intel && intel.paper && intel.paper.id;
    const fillPaper = typeof pd2FillOn === 'function' && pd2FillOn(id);
    const fillForm = (typeof pdTab === 'function' && pdTab() === 'form') || !!document.querySelector('#pd-fillface, :is(#ig-dock, [data-pd-mid]) #pd-og.is-form');
    return { view: window.state.view, paper: pid, fillPaper, fillForm,
      tab: typeof pdTab === 'function' ? pdTab() : null,
      unread: !!(pid && getContract(pid) && getContract(pid).readFirst),
      owed: (() => { try { return detailsOf(getContract(id)).left; } catch (_){ return null; } })(),
      toasts: [...document.querySelectorAll('.toast, [data-toast]')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3) }; }, skipped.id).catch(() => null);
  let landed = await landedOf();
  for (const end = Date.now() + 8000; Date.now() < end && !(landed && (landed.fillPaper || landed.fillForm)); ){ await page.waitForTimeout(150); landed = await landedOf(); }
  check('a new draft opens straight in Fill in beside its paper, marked for its one read, never on the Plan tab',
    !!landed && landed.view === 'dashboard' && landed.paper === skipped.id && (landed.fillPaper || landed.fillForm) && landed.tab !== 'plan' && landed.unread, JSON.stringify(landed));
  await pastFirstWords(page);
  /* the room's head is what 2c measures: opened as a reader opens it */
  await page.evaluate(id => window.openWorkspace(id, { room: true }), skipped.id);
  await page.waitForTimeout(600);

  /* ---------- 2c. THE HEAD DOES NOT OFFER A DOOR TO THE PAGE YOU ARE ON ----
     Owner-asked 9 Sep 2026: "delete the complete key terms button." This is
     exactly the state it drew in — a draft created with the fields skipped,
     standing on Key terms — so the claim is made where the reader met it.

     MEASURED AS PAINT, not as markup: a button removed from one branch and
     left drawing from another looks identical in the source. And read on EVERY
     tab, because the head is the same head on all five and the screenshot was
     only ever of one of them. The CONTROL comes first — the head still draws
     its other acts — or "no button says Complete key terms" would be satisfied
     by a head that failed to render at all. */
  const headOn = async tab => {
    if (tab) { await page.evaluate(t => window.roomGoTab(window.getContract(window.state.activeId), t), tab);
               await page.waitForTimeout(500); }
    return page.evaluate(() => {
      const seen = el => { if (!el) return false; const r = el.getBoundingClientRect();
        return !!(el.offsetParent || r.width) && r.width > 0 && r.height > 0; };
      const head = document.getElementById('ws-head');
      const btns = head ? [...head.querySelectorAll('button')].filter(seen) : [];
      const want = (window.i18t ? window.i18t('ct_complete_key_terms') : 'Complete key terms').toLowerCase();
      const tabEl = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      return {
        acts: btns.map(b => b.textContent.trim()).filter(Boolean),
        says: btns.filter(b => b.textContent.trim().toLowerCase().includes(want)).length,
        na: seen(document.getElementById('ws-next-action')),
        termsTab: seen(tabEl),
        hasTerms: !!(window.getContract(window.state.activeId) || {}).counterparty
      };
    });
  };

  const onTerms = await headOn(null);
  check('the contract really is missing its key terms — the state under test',
    onTerms.hasTerms === false, `counterparty set: ${onTerms.hasTerms}`);
  check('CONTROL: the head still draws its own acts',
    onTerms.acts.length >= 2, onTerms.acts.join(' | '));
  check('the head offers no "Complete key terms" button on Key terms',
    onTerms.says === 0 && !onTerms.na, `matches=${onTerms.says} next-action=${onTerms.na}`);
  check('and the Key terms tab is still the door that carries it',
    onTerms.termsTab === true, `tab visible: ${onTerms.termsTab}`);

  /* RE-POINTED 11 Oct 2026: the Document tab is gone (owner) — retired from
     this loop; the head is asked on every tab the room still draws. */
  /* RE-POINTED 14 Oct 2026 (the one-page Home plan, stage 5): Signing,
     Obligations and History went home; the room draws Overview and Where we are. */
  for (const t of ['stands']) {
    const h = await headOn(t);
    check(`nor on the ${t} tab — the head is the same head on every tab`,
      h.says === 0 && !h.na && h.acts.length >= 2,
      `matches=${h.says} next-action=${h.na} acts=[${h.acts.join(', ')}]`);
  }
  await page.evaluate(() => window.roomGoTab(window.getContract(window.state.activeId), 'terms'));
  await page.waitForTimeout(400);

  /* …and it is a welcome, not a permanent change to where the room opens.
     Opening ANOTHER contract in between is what clears the room's memory of the
     tab — staying on the same one deliberately keeps you where you were, which
     is behaviour this page has always had and which the landing must not
     disturb. So the round trip goes via a different agreement. */
  const other = await page.evaluate(() => (window.state.contracts.find(x => x.id !== window.state.activeId) || {}).id);
  await page.evaluate(id => window.openWorkspace(id, { room: true }), other);
  await page.waitForTimeout(1000);
  await page.evaluate(id => window.openWorkspace(id, { room: true }), skipped.id);
  await page.waitForTimeout(1200);
  const again = await page.evaluate(() => {
    const on = document.querySelector('#ws-tabs [data-ws-tab][aria-selected="true"]');
    return on && on.getAttribute('data-ws-tab');
  });
  /* RE-POINTED 11 Oct 2026: with the Document tab gone the room opens on its
     Overview for every contract — coming back lands where the room opens. */
  check('coming back to it later opens where the room always opens, the Overview',
    again === 'terms', `tab=${again}`);

  /* ---------- 3. HaTi STANDARD TEMPLATE — already asked, now also skippable ---------- */
  await page.evaluate(() => window.setView('templates'));
  await page.waitForTimeout(400);
  const tplId = await page.evaluate(() => {
    const ts = window.myCreatableTemplates ? window.myCreatableTemplates() : [];
    return ts.length ? ts[0].id : null;
  });
  check('a HaTi standard template is available to test', !!tplId, String(tplId));
  if (tplId) {
    await page.evaluate(id => window.openWizard(id), tplId);
    await page.waitForTimeout(700);
    const wz = await page.evaluate(() => ({
      create: !!document.getElementById('wz-create'), skip: !!document.getElementById('wz-skip') }));
    check('HaTi standard template: the form still appears', wz.create);
    check('HaTi standard template: Skip is now offered too', wz.skip);
    const beforeW = await page.evaluate(() => window.state.contracts.length);
    await page.click('#wz-skip');
    await page.waitForTimeout(1200);
    const afterW = await page.evaluate(() => ({
      n: window.state.contracts.length, cp: window.state.contracts[0].counterparty }));
    check('HaTi standard template: Skip creates the draft with blanks intact',
      afterW.n === beforeW + 1 && !afterW.cp, `${beforeW} → ${afterW.n}, counterparty="${afterW.cp}"`);
  }

  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

  const pass = results.filter(r => r.pass).length;
  console.log(`\n${pass}/${results.length} checks passed`);
  await browser.close();
  await h.stop();
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
