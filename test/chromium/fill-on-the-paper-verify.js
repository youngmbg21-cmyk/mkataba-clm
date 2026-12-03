/* FILL IN ON THE PAPER, THE LEGORA WAY (owner picked "The Legora Way" by name, 11 Nov 2026: "Build fill in on the
   paper the Legora way"; and "Open the paper", "Yes, print them", "Back to the Dossier").
   A draft from our own template (two blanks in its opening, nobody named to sign), in the new look:
     0 · the Dossier's card offers "Fill in the contract"
     1 · pressing it fills ON THE PAPER, not in a form: the template's own blanks become lines where they stand, each
         signature line takes a name, the head says "Filling in on the paper · 1 of 7" (every space, filled ones too), the panel says "On the paper"
         with every space in the paper's order and where it stands (§ and the words around it)
     2 · Enter takes you to the next space still to fill, and the panel lights it
     3 · a signature line offers your team as you type; Enter takes the lit one and moves to their line
     4 · their signer typed by hand asks for the email the link goes to
     5 · Enter on the last space saves (the blanks through their writer, the signers through the route's one writer),
         goes back to the Dossier, and the server holds it all
     6 · the signing copy prints the names under the lines
     7 · Stop with something typed asks again in its own words; a second press leaves and nothing is saved
     8 · at the owner's three screens: the first space in view, nothing sideways
     9 · (owner, 12 Nov 2026) a space you do not need is taken away: the × beside it, or Backspace in it while empty;
         a line's only space has no × and stays
    10 · (owner, 12 Nov 2026) the signing route saved while the paper is being filled is what the lines show: the
         names stand on their lines, the empty spaces go, and the panel no longer says "owed"
    11 · (owner, 12 Nov 2026) a name typed on the paper is already in the signing route window when Change is
         pressed; Cancel saves nothing and the name stays typed on the paper
   At the parent 9 and 10 fail: no × is drawn, and a saved route leaves the empty spaces and "owed" standing.
   At the parent (before this change) 1–7 fail: the button opens the white form and a template's blanks are never
   turned into lines.
   Run: node test/chromium/fill-on-the-paper-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, fixtureContract } = require('../helpers');

const OUT = path.join(__dirname, 'shots', 'fill-on-the-paper');
const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let fails = 0;
const check = (name, ok, more) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? ' — ' + (typeof more === 'string' ? more : JSON.stringify(more)) : ''}`); if (!ok) fails++; };
const until = async (page, fn, arg, ms = 12000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_) { return false; } };
const focusOf = () => { const a = document.activeElement; return a ? (a.getAttribute('data-pd2-bl') ? 'b:' + a.getAttribute('data-pd2-bl') : a.getAttribute('data-pd2-ps-name') ? 'n:' + a.getAttribute('data-pd2-ps-name') : a.getAttribute('data-pd2-ps-mail') ? 'm:' + a.getAttribute('data-pd2-ps-mail') : a.tagName) : ''; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  const draft = (id) => Object.assign(fixtureContract(id, 'Cold Chain Haulage', 'Juno Logistics', 'proc', 2000000, 'Draft'), { template: 'RM', fields: { value: '2000000' } });
  await seedWorkspace(h, { contracts: [draft('MK-FP1'), draft('MK-FP2'), draft('MK-FP3'), draft('MK-FP4')], approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  try {
    const screens = [['laptop-a', 1440, 780, 'MK-FP1'], ['laptop-b', 1536, 730, 'MK-FP2'], ['ipad', 1366, 950, 'MK-FP3']];
    for (const [nm, W, H, id] of screens){
      const page = await browser.newPage({ viewport: { width: W, height: H } });
      page.on('pageerror', e => console.log('PAGE ERROR', String(e).slice(0, 300)));
      await page.goto(h.base + '/', { waitUntil: 'networkidle' });
      await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
      await until(page, id => typeof roomHomeLand === 'function' && typeof currentUser === 'function' && !!currentUser() && typeof getContract === 'function' && !!getContract(id), id, 40000);
      await page.evaluate(async id => { await stPrefSet('newLook', true); newLookApply(); roomHomeLand(id); }, id);
      const card = await until(page, id => typeof deskKeyNow === 'function' && deskKeyNow() === 'c:' + id && !!document.querySelector('#ig-dock .pd2-card .pd2-card-go[data-pd-ds-fill]') && !!document.querySelector('#ig-canvas span.field-frozen[data-field]'), id, 20000);
      check(`${nm} 0 the Dossier's card offers Fill in the contract`, card);
      if (!card){ await page.close(); continue; }
      await page.click('#ig-dock .pd2-card .pd2-card-go');
      const on = await until(page, () => !!document.getElementById('pd2-fill-head') && document.querySelectorAll('#ig-canvas [data-pd2-bl]').length >= 2, null, 8000);
      const S = await page.evaluate(() => ({
        form: !!document.querySelector('#pd-og.is-form, [data-pd-mid^="form:"]'),
        head: (document.querySelector('[data-pd2-fh-m]') || {}).textContent || '',
        blanks: [...document.querySelectorAll('#ig-canvas [data-pd2-bl]')].map(b => b.getAttribute('data-pd2-bl')),
        names: document.querySelectorAll('#ig-canvas [data-pd2-ps-name]').length,
        title: ((document.querySelector('#ig-dock .pd2-fp-head b') || {}).textContent || ''),
        rows: [...document.querySelectorAll('#ig-dock [data-pd2-fp-go]')].map(r => r.getAttribute('data-pd2-fp-go')),
        quote: ((document.querySelector('#ig-dock [data-pd2-fp-go="b:effDate"] .pd2-fp-q') || {}).textContent || ''),
        first: (() => { const a = document.activeElement, r = a && a.getBoundingClientRect(); return { f: a && a.getAttribute('data-pd2-bl'), inView: !!r && r.top >= 0 && r.bottom <= innerHeight }; })(),
        sideways: document.documentElement.scrollWidth - innerWidth }));
      /* RE-POINTED 26 Nov 2026 (owner, #1032: "the sequence of the fill on the side panel should be from top to bottom";
         built as "the walk is every space in paper order, filled ones with their answer"): the template's spaces already
         filled (volume, pay days, inspection days) are on the walk and the panel too, in the paper's order, so the head
         counts every space ("1 of 7"); Enter still goes to the next one left (2) */
      const WALK = 'b:effDate,b:material,b:volume,b:payDays,b:inspectDays,s:0,s:1';
      check(`${nm} 1 the black button fills on the paper: every space of the template, filled ones too, and both signature lines, "1 of 7", the panel "On the paper" with where each stands`,
        on && !S.form && new RegExp('\\b1 of ' + WALK.split(',').length + '\\b').test(S.head) && S.blanks.join() === 'effDate,material,volume,payDays,inspectDays' && S.names === 2
        && /On the paper/.test(S.title) && S.rows.join() === WALK && /^§ .+“.*____.*”$/.test(S.quote.trim()), S);
      check(`${nm} 8 the first space in view, nothing sideways`, S.first.f === 'effDate' && S.first.inView && S.sideways <= 0, S.first);
      await page.screenshot({ path: path.join(OUT, `start-${nm}.png`) });
      if (nm !== 'laptop-a'){ await page.close(); continue; }

      /* 2 Enter walks to the next space and the panel lights it */
      /* RE-POINTED 3 Dec 2026 (user testing, 2 Dec 2026: a date is read as people write it — the space is a text box, no
         longer the browser's date picker, so "12012026", the picker's keystrokes, is no date and is kept off the record;
         found when step 5 learned to say what the server held) */
      await page.keyboard.type('1 Dec 2026');
      await page.keyboard.press('Enter');
      const f2 = await until(page, () => document.activeElement && document.activeElement.getAttribute('data-pd2-bl') === 'material' && !!document.querySelector('#ig-dock [data-pd2-fp-go="b:material"].is-cur'), null, 5000);
      check('2 Enter takes you to the next space, and the panel lights it', f2, await page.evaluate(focusOf));
      await page.keyboard.type('pasteurised milk');
      await page.keyboard.press('Enter');
      /* FIXTURE RE-POINTED 3 Dec 2026 (the fix brief of 2 Dec 2026, #2: a built-in template's example numbers are hints,
         never values — "e.g. 5000" with the box empty and listed to fill): the RM paper's volume, pay days and inspection
         days are spaces still to fill, so Enter walks through them (pd2FillNext: the next one left) before the signature
         lines; each is answered, as a person would, and the walk then reaches our line */
      for (const [k, v] of [['volume', '5000'], ['payDays', '30'], ['inspectDays', '7']]){
        await until(page, k => document.activeElement && document.activeElement.getAttribute('data-pd2-bl') === k, k, 5000);
        await page.keyboard.type(v);
        await page.keyboard.press('Enter');
      }
      /* 3 our signature line: the team offered as you type, Enter takes the lit one */
      const f3a = await until(page, () => document.activeElement && document.activeElement.getAttribute('data-pd2-ps-name') === '0:0', null, 5000);
      const me = await page.evaluate(() => currentUser().name);
      await page.keyboard.type(me.slice(0, 3));
      const dd = await until(page, () => { const d = document.querySelector('#ig-canvas [data-pd2-ps-dd="0:0"]'); return d && !d.hidden && /your team/.test(d.textContent); }, null, 4000);
      await page.keyboard.press('Enter');
      const f3 = await until(page, () => document.activeElement && document.activeElement.getAttribute('data-pd2-ps-name') === '1:0', null, 5000);
      check('3 our signature line offers the team as you type; Enter takes it and moves to their line', f3a && dd && f3, await page.evaluate(focusOf));
      /* 4 their signer by hand asks for the email */
      /* a name nobody knows lights "Someone new"; Enter takes it */
      await page.keyboard.type('Wanjiru Otieno');
      await until(page, () => { const d = document.querySelector('#ig-canvas [data-pd2-ps-dd="1:0"]'); return d && !d.hidden && !!d.querySelector('[data-pd2-ps-new].is-on'); }, null, 4000);
      await page.keyboard.press('Enter');
      const f4 = await until(page, () => document.activeElement && document.activeElement.getAttribute('data-pd2-ps-mail') === '1:0', null, 5000);
      check('4 their signer typed by hand asks for the email the link goes to', f4, await page.evaluate(focusOf));
      await page.keyboard.type('wanjiru@junologistics.co.ke');
      await page.screenshot({ path: path.join(OUT, 'signers-laptop-a.png') });
      /* 5 the last Enter saves and goes back to the Dossier; the server holds it */
      await page.keyboard.press('Enter');
      const back = await until(page, id => !document.getElementById('pd2-fill-head') && !!document.querySelector('#ig-dock .pd2-card'), id, 8000);
      const srv = await page.evaluate(async id => { for (let i = 0; i < 40; i++){ const r = await fetch('/api/contracts/' + id, { credentials: 'include' }); const j = await r.json(); const c = j.contract || j;
        const f = c.fields || {}, plan = (c.signerPlan || []).map(s => [s.party, s.name, s.email]);
        if (f.effDate && f.material && plan.length === 2) return { effDate: f.effDate, material: f.material, volume: f.volume, payDays: f.payDays, inspectDays: f.inspectDays, plan }; await new Promise(z => setTimeout(z, 250)); }
        /* a miss says what the server DID hold (3 Dec 2026: it printed nothing, red on main for days with no reason given) */
        const r = await fetch('/api/contracts/' + id, { credentials: 'include' }); const j = await r.json(); const c = j.contract || j;
        return { miss: true, fields: c.fields || {}, form: c.templateForm ? (c.templateForm.values || {}) : null, plan: (c.signerPlan || []).map(s => [s.party, s.name, s.email]) }; }, id);
      check('5 the last Enter saves the blanks and the signers and goes back to the Dossier; the server holds them', back && srv && !srv.miss && srv.effDate === '2026-12-01' && srv.material === 'pasteurised milk' && !!String(srv.volume || '').trim() && !!String(srv.payDays || '').trim() && !!String(srv.inspectDays || '').trim()
        && srv.plan.some(p => p[0] === 'internal' && p[1] === me) && srv.plan.some(p => p[0] === 'counterparty' && p[1] === 'Wanjiru Otieno' && p[2] === 'wanjiru@junologistics.co.ke'), { back, srv });
      /* 6 the signing copy prints the names */
      await page.evaluate(id => pdSignOpen(id), id);
      const printed = await until(page, () => document.querySelectorAll('#ig-canvas .rl-sigplan').length === 2, null, 8000);
      const P = await page.evaluate(() => [...document.querySelectorAll('#ig-canvas .rl-sigplan')].map(x => x.textContent.trim()));
      check('6 the signing copy prints the signers under the lines', printed && P.some(t => t.includes('Wanjiru Otieno')), P);
      await page.close();
    }

    /* 7 STOP asks again, then leaves with nothing saved (a fourth draft) */
    {
      const page = await browser.newPage({ viewport: { width: 1440, height: 780 } });
      await page.goto(h.base + '/', { waitUntil: 'networkidle' });
      await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
      await until(page, () => typeof roomHomeLand === 'function' && typeof getContract === 'function' && !!getContract('MK-FP4'), null, 40000);
      await page.evaluate(async () => { await stPrefSet('newLook', true); newLookApply(); roomHomeLand('MK-FP4'); });
      const card = await until(page, () => deskKeyNow() === 'c:MK-FP4' && !!document.querySelector('#ig-dock .pd2-card .pd2-card-go[data-pd-ds-fill]'), null, 20000);
      if (card){
        await page.click('#ig-dock .pd2-card .pd2-card-go');
        const on = await until(page, () => !!document.querySelector('#ig-canvas [data-pd2-bl="material"]'), null, 8000);
        if (on){
          await page.click('#ig-canvas [data-pd2-bl="material"]'); await page.keyboard.type('chilled cream');
          /* RE-POINTED 26 Nov 2026 (owner: no Save or Stop on Fill in's bar; leaving asks "Save or Discard"): moving away
             with something typed asks once in the middle; Discard ends it and nothing is saved */
          const noBtns = await page.evaluate(() => !document.querySelector('#pd2-fill-head [data-pd2-fill-save], #pd2-fill-head [data-pd2-fill-discard]'));
          await page.evaluate(() => caGo({ kind: 'go', place: 'board' }));
          /* RE-POINTED 26 Nov 2026 (the same ruling; this file's own wait answers true or false, never the words): the
             question's Discard is waited for, then its words are read */
          await until(page, () => !!document.querySelector('#modal-root [data-pd2-fl-stop]'), null, 5000);
          const asked = await page.evaluate(() => (document.querySelector('#modal-root [data-pd2-fl-stop]') || {}).textContent || null);
          await page.click('#modal-root [data-pd2-fl-stop]');
          const gone = await until(page, () => !document.getElementById('pd2-fill-head') && !pd2FillOn('MK-FP4'), null, 5000);
          const kept = await page.evaluate(() => (getContract('MK-FP4').fields || {}).material || '');
          check('7 no Save or Stop on the bar; leaving with something typed asks Save or Discard; Discard keeps nothing', noBtns && /discard/i.test(String(asked)) && gone && !kept, { noBtns, asked, kept });
        } else check('7 Stop asks again (the filling never opened)', false);
      } else check('7 Stop asks again (the card never came)', false);
      await page.close();
    }

    /* 9 · 10 THE EXTRA SPACES GO, AND THE LINES FOLLOW THE ROUTE (the fourth draft again: 7 saved nothing) */
    {
      const page = await browser.newPage({ viewport: { width: 1440, height: 780 } });
      page.on('pageerror', e => console.log('PAGE ERROR', String(e).slice(0, 300)));
      await page.goto(h.base + '/', { waitUntil: 'networkidle' });
      await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
      await until(page, () => typeof roomHomeLand === 'function' && typeof getContract === 'function' && !!getContract('MK-FP4'), null, 40000);
      await page.evaluate(async () => { await stPrefSet('newLook', true); newLookApply(); roomHomeLand('MK-FP4'); });
      const card = await until(page, () => deskKeyNow() === 'c:MK-FP4' && !!document.querySelector('#ig-dock .pd2-card .pd2-card-go[data-pd-ds-fill]'), null, 20000);
      if (card) await page.click('#ig-dock .pd2-card .pd2-card-go');
      const on = card && await until(page, () => !!document.querySelector('#ig-canvas [data-pd2-ps-more="1"]') && !!document.querySelector('#ig-canvas [data-pd2-ps-name="1:0"]'), null, 8000);
      if (on){
        const count = () => page.evaluate(() => ({ theirs: document.querySelectorAll('#ig-canvas [data-pd2-ps-name^="1:"]').length, rmTheirs: document.querySelectorAll('#ig-canvas [data-pd2-ps-rm^="1:"]').length, rmOurs: document.querySelectorAll('#ig-canvas [data-pd2-ps-rm^="0:"]').length }));
        const one = await count();
        await page.click('#ig-canvas [data-pd2-ps-more="1"]');
        await until(page, () => !!document.querySelector('#ig-canvas [data-pd2-ps-name="1:1"]'), null, 4000);
        await page.click('#ig-canvas [data-pd2-ps-more="1"]');
        await until(page, () => !!document.querySelector('#ig-canvas [data-pd2-ps-name="1:2"]'), null, 4000);
        const three = await count();
        if (three.rmTheirs) await page.click('#ig-canvas [data-pd2-ps-rm="1:2"]');
        await until(page, () => document.querySelectorAll('#ig-canvas [data-pd2-ps-name^="1:"]').length === 2, null, 4000);
        const two = await count();
        await page.click('#ig-canvas [data-pd2-ps-name="1:1"]'); await page.keyboard.press('Backspace');
        await until(page, () => document.querySelectorAll('#ig-canvas [data-pd2-ps-name^="1:"]').length === 1, null, 4000);
        const back = await count();
        await page.click('#ig-canvas [data-pd2-ps-name="1:0"]'); await page.keyboard.press('Backspace');
        const last = await count();
        check('9 a space you do not need is taken away by its × or by Backspace while empty; a line\'s only space has no × and stays',
          one.theirs === 1 && one.rmTheirs === 0 && one.rmOurs === 0 && three.theirs === 3 && three.rmTheirs === 3 && two.theirs === 2 && back.theirs === 1 && back.rmTheirs === 0 && last.theirs === 1, { one, three, two, back, last });
        await page.screenshot({ path: path.join(OUT, 'spaces-laptop-a.png') });
        /* 11 a name typed on the paper is in the route window; Cancel keeps it on the paper and saves nothing */
        await page.click('#ig-canvas [data-pd2-ps-name="1:0"]'); await page.keyboard.type('Wanjiru Otieno');
        await page.keyboard.press('Escape');
        const door = await page.$('#ig-dock [data-pd-og-route]');
        if (door) await door.click();
        const win = !!door && await until(page, () => !!document.getElementById('sp-save'), null, 8000);
        const inWin = win ? await page.evaluate(() => { const w = document.getElementById('sr-win') || document.getElementById('sp-save').closest('.modal, [role="dialog"]') || document.body;
          return /Wanjiru Otieno/.test(w.textContent) || [...w.querySelectorAll('input')].some(i => /Wanjiru Otieno/.test(i.value)); }) : false;
        if (win) await page.click('#sp-cancel');
        await until(page, () => !document.getElementById('sp-save'), null, 4000);
        const after = await page.evaluate(() => ({ typed: (document.querySelector('#ig-canvas [data-pd2-ps-name="1:0"]') || {}).value || '', plan: (getContract('MK-FP4').signerPlan || []).length }));
        check('11 a name typed on the paper is in the route window; Cancel saves nothing and keeps it on the paper', win && inWin && after.typed === 'Wanjiru Otieno' && after.plan === 0, { win, inWin, after });
        await page.evaluate(() => { const i = document.querySelector('#ig-canvas [data-pd2-ps-name="1:0"]'); if (i){ i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); } });
        /* 10 the route saved (its one writer), then what the route window's Save does to the paper being filled */
        await page.click('#ig-canvas [data-pd2-ps-more="1"]');
        await until(page, () => !!document.querySelector('#ig-canvas [data-pd2-ps-name="1:1"]'), null, 4000);
        const why = await page.evaluate(() => { const c = getContract('MK-FP4'), me = currentUser();
          const w = saveSignerPlan(c, [{ party: 'internal', name: me.name, email: me.email, memberId: me.id, role: 'CEO' }, { party: 'counterparty', name: 'Simon Jordan', email: 'simon@junologistics.co.ke', role: 'CIO' }]);
          if (!w) pd2FillRouteSync(c); return w; });
        const tied = await until(page, () => !document.querySelector('#ig-canvas [data-pd2-ps-name]') && document.querySelectorAll('#ig-canvas .pd2-ps-nm').length === 2, null, 6000);
        const T = await page.evaluate(() => ({ names: [...document.querySelectorAll('#ig-canvas .pd2-ps-nm')].map(x => x.textContent.trim()), inputs: document.querySelectorAll('#ig-canvas [data-pd2-ps-name]').length,
          owed: [...document.querySelectorAll('#ig-dock [data-pd2-fp-go^="s:"] .pd2-fp-owed')].filter(o => !o.hidden).length,
          said: [...document.querySelectorAll('#ig-dock [data-pd2-fp-go^="s:"] [data-pd2-fp-state]')].map(x => x.textContent.trim()) }));
        check('10 the route saved while filling is what the lines show: both names on their lines, no empty space left, nothing "owed" for who signs',
          !why && tied && T.names.includes('Simon Jordan') && T.inputs === 0 && T.owed === 0 && T.said.some(t => /Simon Jordan/.test(t)), { why, T });
        await page.screenshot({ path: path.join(OUT, 'route-tied-laptop-a.png') });
      } else { check('9 a space is taken away (the filling never opened)', false); check('10 the lines follow the route (the filling never opened)', false); }
      await page.close();
    }
  } finally {
    await browser.close(); await h.stop();
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
