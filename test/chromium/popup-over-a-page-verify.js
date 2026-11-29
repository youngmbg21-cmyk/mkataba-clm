/* A POP-UP OPENED FROM A PAGE SITS ON TOP OF IT (owner, 28 Nov 2026: "Ask Legal moves me to another page … fix the
   structural problem"; f1281).
   #modal-root was one slot: any pop-up opened from a page drawn in it (New agreement, Duties, Key terms, Where the deal
   stands, History) threw the page away, so closing the pop-up left the reader on whatever lay under. Now the page is
   parked just beneath (#modal-under) and comes back when the pop-up closes — by its Cancel, Esc, the scrim or the bar's ‹ —
   and a move to another page still puts both away.
   At the parent: every page is gone after its pop-up closes, and Ask Legal leaves New agreement.
   Run: node test/chromium/popup-over-a-page-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');
const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const until = async (p, fn, a, ms = 15000) => { try { await p.waitForFunction(fn, a, { timeout: ms }); return true; } catch (_) { return false; } };
let fails = 0; const check = (n, ok, m) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${m ? ' — ' + (typeof m === 'string' ? m : JSON.stringify(m)) : ''}`); if (!ok) fails++; };
(async () => {
  const h = await startHati(); await seedWorkspace(h);
  const b = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  try {
    await p.goto(h.base + '/', { waitUntil: 'networkidle' });
    await p.fill('#li-email', 'admin@example.co.ke'); await p.fill('#li-pass', 'adminpassword1'); await p.click('#li-go');
    await until(p, () => typeof openNewAgreement === 'function' && !!currentUser() && !!getContract('MK-B1'), null, 40000);
    const top = () => p.evaluate(() => { const x = document.querySelector('#modal-root .modal-in'); return !x ? 'none' : (x.hasAttribute('data-dlg-page') ? 'page' : 'popup'); });
    const probe = () => p.evaluate(() => lgpOpen({ id: 'probe', title: 'A small question', html: '<p>x</p>', primary: { label: 'OK' } }));
    const pageUp = () => until(p, () => !!document.querySelector('#modal-root .modal-in[data-dlg-page]'), null, 6000);
    /* 1 every page drawn on top comes back after a pop-up opened from it closes */
    for (const [name, js] of [['New agreement', () => openNewAgreement({})], ['Duties', () => dutiesOpen(getContract('MK-B1'))],
      ['Key terms', () => pdKtMid('MK-B1')], ['Where the deal stands', () => pd2StandsOpen('MK-B1')], ['History', () => pd2HistOpen('MK-B1')]]) {
      await p.evaluate(() => { try { closeModal(); } catch (_) {} roomHomeLand('MK-B1', { open: true }); });
      await p.waitForTimeout(600);
      await p.evaluate(js);
      if (!(await pageUp())) { check(`1 ${name}: its page opens`, false, await top()); continue; }
      await probe(); await p.waitForTimeout(300);
      const under = await p.evaluate(() => !!document.querySelector('#modal-under .modal-in[data-dlg-page][inert], #modal-under [inert] .modal-in[data-dlg-page]'));
      check(`1 ${name}: the pop-up stands over the page, the page waits beneath`, (await top()) === 'popup' && under);
      await p.keyboard.press('Escape');
      check(`1 ${name}: closing the pop-up brings the page back`, await pageUp(), await top());
    }
    /* 2 Ask Legal opens the request over New agreement; every way out of it comes back to the sheet, words kept */
    await p.evaluate(() => { try { closeModal(); } catch (_) {} openNewAgreement({}); });
    await until(p, () => !!document.querySelector('#na-legal'), null, 8000);
    const box = '#na-root textarea, #na-root input[type=text]';
    await p.fill(box, 'A short NDA with Nandi Dairy').catch(() => {});
    for (const [way, act] of [['Cancel', () => p.click('#modal-root [data-dlg-cancel]')], ['Esc', () => p.keyboard.press('Escape')],
      ['the bar\'s ‹', () => p.evaluate(() => deskGoBack())]]) {
      await p.click('#na-legal');
      const asked = await until(p, () => !!document.getElementById('ik-title') && !!document.querySelector('#modal-under #na-root'), null, 6000);
      check(`2 Ask Legal opens the request over the sheet (${way})`, asked, await top());
      await act();
      const back = await until(p, () => !!document.querySelector('#modal-root #na-root') && !document.getElementById('ik-title'), null, 6000);
      const kept = await p.evaluate(s => (document.querySelector(s) || {}).value || '', box);
      check(`2 ${way} brings New agreement back with the words kept`, back && /Nandi Dairy/.test(kept), { back, kept });
    }
    /* 3 a move to another page puts the pop-up AND the page beneath away (nothing typed: nothing to ask) */
    await p.fill(box, '').catch(() => {});
    await p.click('#na-legal'); await until(p, () => !!document.getElementById('ik-title'), null, 6000);
    await p.evaluate(() => CA_GO.settings());
    const gone = await until(p, () => state.view === 'team' && !document.querySelector('#modal-root .modal-in, #modal-under .modal-in'), null, 8000);
    check('3 a move to another page puts both layers away', gone, await p.evaluate(() => state.view + ' ' + document.querySelectorAll('#modal-root .modal-in, #modal-under .modal-in').length));
    check('no page errors', !errs.length, errs);
  } catch (e) { check('ran to the end', false, String(e).slice(0, 300)); }
  await b.close(); await h.stop();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
  process.exit(fails ? 1 : 0);
})();
