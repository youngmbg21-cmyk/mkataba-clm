/* ONE BACK HISTORY (owner, 28 Nov 2026: "when I press back to go back to the page I was on, it does not take me there …
   fix the structural problem"; f1282).
   ‹ walks the pages really visited: the page New agreement turns beneath itself (naHomeFirst) is not a visit; the
   browser's own Back walks the same trail (it left HaTi before); the bar's ‹ and the browser's Back keep in step; Back
   with a pop-up over a page closes the pop-up and the page stays.
   At the parent: 1 and 2 land on Contracts or the Board, 3 leaves HaTi; 6 lands on Settings (B-6, 29 Nov 2026).
   Run: node test/chromium/one-back-history-verify.js */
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
  const view = () => p.evaluate(() => (typeof state === 'object' && state) ? state.view : '(left HaTi)').catch(() => '(left HaTi)');
  const go = async k => { await p.evaluate(k => CA_GO[k](), k); await until(p, () => !document.querySelector('#modal-root .modal-in'), null, 3000); await p.waitForTimeout(700); };
  const bar = async () => { await p.evaluate(() => deskGoBack()); await p.waitForTimeout(900); };
  const browserBack = async () => { await p.goBack({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1200); };
  const fresh = async () => {
    await p.goto(h.base + '/', { waitUntil: 'networkidle' });
    await until(p, () => typeof CA_GO === 'object' && !!currentUser(), null, 40000); await p.waitForTimeout(800);
  };
  try {
    await p.goto(h.base + '/', { waitUntil: 'networkidle' });
    await p.fill('#li-email', 'admin@example.co.ke'); await p.fill('#li-pass', 'adminpassword1'); await p.click('#li-go');
    await fresh();
    /* 1 Parties → Approvals → New agreement → Cancel → ‹ = Parties */
    await go('parties'); await go('approvals');
    await p.evaluate(() => openNewAgreement({})); await until(p, () => !!document.querySelector('#na-root'), null, 6000); await p.waitForTimeout(900);
    await p.evaluate(() => closeModalGuarded()); await p.waitForTimeout(900);
    check('1 closing New agreement lands where it was opened', (await view()) === 'approvals', await view());
    await bar();
    check('1 ‹ then goes to the page before (Parties), never the page the sheet turned beneath it', (await view()) === 'customers', await view());
    /* 2 the same with Ask Legal on the way */
    await go('oblig'); await go('approvals');
    await p.evaluate(() => openNewAgreement({})); await until(p, () => !!document.querySelector('#na-legal'), null, 6000); await p.waitForTimeout(900);
    await p.click('#na-legal'); await until(p, () => !!document.getElementById('ik-title'), null, 6000);
    await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    await p.evaluate(() => closeModalGuarded()); await p.waitForTimeout(900);
    await bar();
    check('2 after Ask Legal and Cancel, ‹ goes to the page before (Duties)', (await view()) === 'obligations', await view());
    /* 3 the browser's own Back walks HaTi's pages */
    await fresh(); await go('approvals'); await go('settings'); await go('oblig');
    await browserBack();
    check('3 the browser\'s Back goes to the page before (Settings)', (await view()) === 'team', await view());
    await browserBack();
    check('3 and again (Approvals), still inside HaTi', (await view()) === 'approvals', await view());
    /* 4 the bar's ‹ and the browser's Back keep in step */
    await go('settings'); await go('oblig');
    await bar();
    check('4 the bar\'s ‹ goes to Settings', (await view()) === 'team', await view());
    await browserBack();
    check('4 then the browser\'s Back goes on to Approvals, never a dead press', (await view()) === 'approvals', await view());
    /* 5 Back with a pop-up over a page closes the pop-up; the page stays */
    await go('parties');
    await p.evaluate(() => openNewAgreement({})); await until(p, () => !!document.querySelector('#na-legal'), null, 6000); await p.waitForTimeout(900);
    await p.click('#na-legal'); await until(p, () => !!document.getElementById('ik-title'), null, 6000);
    await browserBack();
    const st = await p.evaluate(() => ({ req: !!document.getElementById('ik-title'), sheet: !!document.querySelector('#modal-root #na-root') }));
    check('5 the browser\'s Back closes the pop-up and New agreement stands', !st.req && st.sheet, st);
    /* 6 B-6 (owner, 29 Nov 2026: "make Back reopen the Duties page"): a page over a contract is a step of its own */
    const mid = () => p.evaluate(() => (typeof pdMidKeyNow === 'function' ? pdMidKeyNow() : ''));
    await p.keyboard.press('Escape'); await p.evaluate(() => { try { closeModalAll(); } catch (_){} });
    await go('settings');
    await p.evaluate(() => dutiesOpen(getContract('MK-B1'))); await until(p, () => pdMidKeyNow() === 'obs:MK-B1', null, 8000); await p.waitForTimeout(700);
    await go('board');
    await bar();
    await until(p, () => pdMidKeyNow() === 'obs:MK-B1', null, 6000);
    check('6 Duties → Board, ‹ reopens the Duties page', (await mid()) === 'obs:MK-B1', await mid());
    await bar();
    check('6 and ‹ again goes to the page before it (Settings), never only to the paper beneath', (await view()) === 'team', await view());
    await p.evaluate(() => roomHomeLand('MK-A2', { open: true })); await p.waitForTimeout(1500);
    await p.evaluate(() => dutiesOpen(getContract('MK-A2'))); await until(p, () => pdMidKeyNow() === 'obs:MK-A2', null, 8000); await p.waitForTimeout(700);
    await go('settings');
    await browserBack(); await until(p, () => pdMidKeyNow() === 'obs:MK-A2', null, 6000);
    check('6 the browser\'s Back reopens it too', (await mid()) === 'obs:MK-A2', await mid());
    await p.evaluate(() => pdMidClose()); await p.waitForTimeout(900);
    await bar();
    check('6 a page closed on purpose is not reopened by the next ‹', (await mid()) === '', await mid());
    check('no page errors', !errs.length, errs);
  } catch (e) { check('ran to the end', false, String(e).slice(0, 300)); }
  await b.close(); await h.stop();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
  process.exit(fails ? 1 : 0);
})();
