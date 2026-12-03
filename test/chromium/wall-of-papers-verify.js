/* THE CONTRACTS PLACE, "WALL OF PAPERS" (round 13 of the redesign: the owner
   picked "Wall of papers" by name and said yes to the archive leaving the
   Quick filters box for a button of its own, 17 Oct 2026; js/views/register.js
   regArchiveBtnHtml, js/views/intelligence.js igWallCardHtml)

   WHAT THIS PINS, driven in a real browser on the Contracts place
     1 each contract is a small paper — the top of its first page, its title
       and party on it, nothing stamped over them — and under it the stage in
       words, the number with its value, the party
     2 a contract on a private stream wears a lock with its stream's name; a
       deal kept to its list is a hatched paper with its code name, its stream
       where the value would be and "Kept to its list" for the party
     3 the archive is its own button beside Wall | List, with its count (the
       shelf it opens); one press shows the shelf, a second the live book;
       the Quick filters box no longer offers it
     4 the owner's three screens: the head with Archive · Wall · List and two
       rows of papers in view, nothing sideways
   Waits ask for the state, bounded; a missing part reports.
   Run: node test/chromium/wall-of-papers-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const H = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = process.env.HATI_SHOT_DIR || '';
let failures = 0;
const check = (name, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
  if (!pass) failures++;
};

(async () => {
  const h = await H.startHati({ HATI_AGENTS_AUTO: 'off' });
  const extra = [1, 2, 3, 4, 5, 6, 7, 8].map(i => H.fixtureContract('MK-W' + i, 'Supply agreement ' + i, 'Party ' + i + ' AB', H.FOLDER_A, 100000 * i, i % 2 ? 'Signed' : 'Draft'));
  const arch = H.fixtureContract('MK-AR1', 'Old lease', 'Landlord AB', H.FOLDER_A, 50000, 'Signed'); arch.archived = true;
  await H.seedWorkspace(h, { contracts: [...H.FIXTURES, ...extra, arch], approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    const until = async (fn, arg, ms = 8000) => { let v; const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { v = await page.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await page.waitForTimeout(120); }
      return v; };
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await until(() => window.state && state.contracts && state.contracts.some(c => c.id === 'MK-W8'), null, 20000);
    await page.keyboard.press('Escape').catch(() => {});
    /* a private stream, and a deal kept to its list (its stand-in, as the server sends it) */
    const folder = await page.evaluate(() => { const c = getContract('MK-W1');
      state.settings = state.settings || {}; state.settings.privateStreams = { [c.folder]: { on: true, ids: [currentUser().id] } };
      state.contracts.push({ id: 'MK-0412', contractNo: 'MK-0412', name: 'Project Falcon', counterparty: '', folder: c.folder, status: 'Under Review', _codeNamed: true, _light: true });
      return ((FOLDERS || {})[c.folder] || {}).name || ''; });
    /* 20 Oct 2026 (owner: "make the contracts landing page be on list as opposed to paper"): the Contracts
       place lands on the List now; this check is about the Wall, so it picks Wall as a reader would */
    await page.evaluate(() => { if (window.regPlaceSet) regPlaceSet({ show: 'wall' }); });
    await page.evaluate(() => setView('register'));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): Contracts opens on its Folders; Wall is pressed */
    await until(() => !!document.querySelector('[data-ctf-show="wall"]') || !!document.getElementById('ig-wall'), null, 10000);
    await page.evaluate(() => { const b = document.querySelector('[data-ctf-show="wall"]'); if (b) b.click(); });
    await until(() => document.querySelectorAll('#ig-wall .igw-card').length > 8, null, 10000);
    const CARD = id => { const b = document.querySelector(`#ig-wall .igw-card[data-ig-pick="${id}"]`); if (!b) return null;
      const s = b.querySelector('.igw-sheet').getBoundingClientRect(), t = b.querySelector('.igw-sheet .igw-t');
      return { w: Math.round(s.width), h: Math.round(s.height), t: t ? t.textContent : '', stamp: !!b.querySelector('.igw-stamp'),
        coded: b.querySelector('.igw-sheet').classList.contains('is-coded'), bg: getComputedStyle(b.querySelector('.igw-sheet')).backgroundImage,
        /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762; THE WALL AS DRAWN, round 6): under the sheet one
           foot (.igw2-foot) — the party, the stage in words and the value; the number is no longer printed */
        /* RE-POINTED (P-31, owner's pick 20 Nov 2026: the Stripe wall): the foot is the other side, a soft standing BADGE
           (.igw2-st .reg-badge) and the end date (.igw2-end); NO MONEY — ref reads any value still printed there */
        m: ((b.querySelector('.igw2-st .reg-badge') || {}).textContent || '').trim(), ref: ((b.querySelector('.igw2-st b') || {}).textContent || '').trim(),
        end: ((b.querySelector('.igw2-st .igw2-end') || {}).textContent || '').trim(), foot: ((b.querySelector('.igw2-foot') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
        nm: ((b.querySelector('.igw2-who') || {}).textContent || '').trim(), lock: ((b.querySelector('.igw-lock') || {}).textContent || '').trim(),
        under: !!b.querySelector('.igw2-foot') && b.querySelector('.igw2-foot').getBoundingClientRect().top >= s.bottom - 1 }; };

    /* 1 the paper and its facts */
    const D = await page.evaluate(CARD, 'MK-W2');
    check('1a a small paper, the top of its first page (wider than tall), its title on it and nothing stamped over it',
      /* RE-POINTED 16 Nov 2026 (#762): the new look's EVEN TILES draw a larger paper; its shape stands */ !!D && D.w >= 110 && D.w <= 300 && D.w / D.h > 1.4 && D.w / D.h < 1.7 && /Supply agreement 2/.test(D.t) && !D.stamp, JSON.stringify(D));
    const val = await page.evaluate(() => fmtMoneyShortOf(getContract('MK-W2')));
    /* RE-POINTED (P-31, owner's pick 20 Nov 2026: the Stripe wall; MONEY IS NEVER A BIG PART OF A PAGE): under the paper the
       party, the stage as a soft badge and the end date — and NO value */
    const endW = await page.evaluate(() => { const c = getContract('MK-W2'); let e = ''; try { e = String((typeof effectiveExpiry === 'function' ? effectiveExpiry(c) : c.expiry) || '').slice(0, 10); } catch (_) { e = String(c.expiry || '').slice(0, 10); }
      return e ? (typeof regDotDate === 'function' ? regDotDate(e) : e) : ''; });
    /* RE-POINTED 21 Nov 2026 (P-31, as drawn): the badge says one of three words; a draft is In review */
    /* RE-POINTED 3 Dec 2026 (THE BOOK'S NUMBERS — ONE DEFINITION EACH, owner 2 Dec 2026: "Drafting and In review apart";
       regLsStandOf, js/bookcount.js): a Draft's badge says Drafting, an Under Review one In review */
    check('1b under it: the party, the stage as a soft badge, the end date; no value', !!D && D.under && /^Drafting$/.test(D.m) && !D.ref && (!val || val === '\u2014' || !D.foot.includes(val)) && D.end === endW && D.nm === 'Party 2 AB',
      JSON.stringify({ m: D && D.m, ref: D && D.ref, end: D && D.end, endW, nm: D && D.nm, foot: D && D.foot, val }));

    /* 2 private and kept to its list */
    const P = await page.evaluate(CARD, 'MK-W1');
    check('2a a contract on a private stream wears a lock with its stream\'s name', !!P && !!folder && P.lock === folder, JSON.stringify({ lock: P && P.lock, folder }));
    /* the stand-in is the book's last paper: the wall draws twelve at a time
       since 18 Oct 2026 (round 13 as drawn), so Show more brings it — the
       shared list foot's "Show N more" since Part 8 (21 Oct 2026, the owner
       picked "the Legora way"; it was [data-ig-wall-more]) */
    /* the press resolves the LIVE button at press time: a repaint between finding it and pressing it
       detached the one found (GitHub, 23 Oct 2026), so it is pressed in the page, bounded */
    for (let i = 0; i < 40 && !(await page.$('#ig-wall .igw-card[data-ig-pick="MK-0412"]')); i++) {
      const n0 = await page.evaluate(() => { const b = document.querySelector('#ig-wall [data-lh-more="wall"]'); if (!b) return -1;
        const n = document.querySelectorAll('#ig-wall .igw-card').length; b.click(); return n; });
      if (n0 < 0) break;
      await page.waitForFunction(n => document.querySelectorAll('#ig-wall .igw-card').length > n, n0, { timeout: 4000 }).catch(() => {});
    }
    const C = await page.evaluate(CARD, 'MK-0412');
    /* RE-POINTED (P-31, owner's pick 20 Nov 2026: the Stripe wall): the foot carries no value, so the stream that stood in
       for a code-named deal's value is gone with it (RETIRED: no money and no stand-in under any paper); the hatched paper,
       its code name, "Kept to its list" and no private lock stand */
    check('2b a deal kept to its list: a hatched paper with its code name, "Kept to its list", no value under it',
      !!C && C.coded && /repeating-linear-gradient/.test(C.bg) && /Project Falcon/.test(C.t) && !C.ref && C.nm === 'Kept to its list' && !C.lock, JSON.stringify(C));
    if (OUT) await page.screenshot({ path: path.join(OUT, 'wall-of-papers-1440x780.png') });

    /* 3 the archive's own door */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Archive button beside Wall | List is not drawn in
       the new look (.ct-arch, 0px); the shelf's own door is the Folders page's "Ended & archived" ([data-ctf-ended],
       round 6), which shows the archived and only them; the Folders' way back (‹, .ctf-back) brings the live book */
    await page.evaluate(() => { const b = document.querySelector('.ctf-back'); if (b) b.click(); else { const R = regState(); R.view = 'all'; } });
    const A0 = await until(() => { const b = document.querySelector('[data-ctf-ended]'); return b && b.getBoundingClientRect().width > 0 ? { word: b.innerText.replace(/\s+/g, ' ').trim(),
      inBox: [...document.querySelectorAll('#reg-view-sel option')].map(o => o.value).includes('archived') } : null; }, null, 10000);
    check('3a the archive is its own door (Folders\' "Ended & archived"); the Quick filters box no longer offers it', !!A0 && /Ended/i.test(A0.word) && !A0.inBox, JSON.stringify(A0));
    if (A0) await page.evaluate(() => document.querySelector('[data-ctf-ended]').click());
    await page.evaluate(() => { const b = document.querySelector('[data-ctf-show="wall"]'); if (b && !document.getElementById('ig-wall')) b.click(); });
    const A1 = await until(() => regState().view === 'archived' && document.querySelectorAll('#ig-wall .igw-card').length ? { ids: [...document.querySelectorAll('#ig-wall .igw-card')].map(x => x.getAttribute('data-ig-pick')) } : null);
    check('3b one press shows the shelf — the archived, and only them', !!A1 && JSON.stringify(A1.ids) === JSON.stringify(['MK-AR1']), JSON.stringify(A1));
    await page.evaluate(() => { const b = document.querySelector('.ctf-back'); if (b) b.click(); });
    await until(() => !!document.querySelector('[data-ctf-show="wall"]'), null, 8000);
    await page.evaluate(() => { const b = document.querySelector('[data-ctf-show="wall"]'); if (b) b.click(); });
    const A2 = await until(() => { if (regState().view === 'archived') return null; const n = document.querySelectorAll('#ig-wall .igw-card').length; if (!n) return null;
      return { n, want: Math.min(12, regFiltered().length), arch: !!document.querySelector('#ig-wall .igw-card[data-ig-pick="MK-AR1"]') }; });
    /* the live book's first twelve again: a new narrowing starts at twelve (round 13 as drawn) */
    check('3c the way back brings the live book', !!A2 && A2.n === A2.want && !A2.arch, JSON.stringify(A2));

    /* 4 the owner's three screens. RE-POINTED 22 Oct 2026 (Part 8, the list
       head the Legora way): on the 1536×730 laptop the taller head pushes the
       Wall down, and the owner answered "A — leave it, you scroll a little to
       see the second row". There the second row must START on the screen;
       on the other two it still stands whole. */
    for (const [w, ht] of [[1440, 780], [1536, 730], [1366, 950]]) {
      await page.setViewportSize({ width: w, height: ht }); await page.waitForTimeout(400);
      const F = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
        /* RE-POINTED 16 Nov 2026 (#762): the head's Wall | List switch (no Archive button beside it in the new look) */
        const seg = r('[data-reg-home] .ct-seg'), a = seg;
        const cards = [...document.querySelectorAll('#ig-wall .igw-card')].map(x => x.getBoundingClientRect());
        const tops = [...new Set(cards.map(c => Math.round(c.top)))].sort((x, y) => x - y);
        const second = cards.filter(c => Math.round(c.top) === tops[1]);
        const scrollOk = innerWidth === 1536 && innerHeight === 730;
        return { head: !!a && !!seg && a.top >= 0 && seg.right <= innerWidth,
          rows2: tops.length >= 2 && second.length > 0 && (scrollOk ? second.every(c => c.top < innerHeight) : second.every(c => c.bottom <= innerHeight)),
          short: second.length ? Math.round(Math.max(...second.map(c => c.bottom)) - innerHeight) : null,
          side: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      check(`4 ${w}×${ht}: Wall · List in view, two rows of papers on the screen${w === 1536 ? ' (the second starts on it: owner, scroll a little)' : ''}, nothing sideways`, F.head && F.rows2 && F.side, JSON.stringify(F));
      if (OUT) await page.screenshot({ path: path.join(OUT, `wall-of-papers-${w}x${ht}.png`) });
    }
  } catch (e) { check('the stage ran to the end', false, e && e.stack); }
  finally {
    check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
    await browser.close(); await h.stop();
    console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
    process.exit(failures ? 1 : 0);
  }
})();
