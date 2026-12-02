/* THE OTHER SIDE'S PAGES AS OURS (owner, 8 Nov 2026: "move away from the cards views into the page views just like we
   have done into hati"; "mimic what is in the owner side"; "the other side is not supposed to have AI ability").
   Behind the company's own setting "new look for people outside" (outsideLookOn).
     1 · Redlines: our cards stand in the right-hand panel under Redlines · Where we are · Notes; one road of four stops
     2 · a card, its note beside the paper and its clause are lit together, pressed from either
     3 · Counter opens their clause on the paper (fix 12, 2 Dec 2026), no Jambo; Save asks nothing; their Notes has two rooms
         (their team · us) and the pin's room switch; no change code (CHG-…) reaches their screen
     4 · their team's note travels on the link and is served only to their party's links: never to our seat nor the
         waiting count
     5 · Send back stands in the panel (what goes, a message, one button) and sends
     6 · History is our History's table (Time · Who · What happened · Kind · Outcome — RE-POINTED, P-44, owner's pick
         20 Nov 2026: History on both sides the Legora + Stripe way; their own acts say "You", chips All · Changes ·
         Decisions, the two switches The wording · The notes, a foot line that our internal notes are never there), no
         change codes; Where we are and Signing are page views (nothing boxed)
     7 · the emails: the invitation is the drawn letter without the sender's new look; the reminder is a letter; the
         code says it opens the link; the code screen and the status page wear the black bar
     8 · the phone: nothing moves sideways
     9 · (owner, 8 Nov 2026: "fix both") a: their clause page shows the clause's name, never a box they may not use, and
         what they type lands in the wording — no "Formatting only"; b: Send back's lines each on one line, panel-wide
   At the parent 1–7 and 9 fail; 8 held already (their page never scrolled sideways — the tabs were cut instead) and guards it.
   Run: node test/chromium/their-pages-as-ours-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHatiWithMail } = require('../helpers');
const W = require('../round7-world');

const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let fails = 0;
const check = (name, ok, more) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? ' — ' + (typeof more === 'string' ? more : JSON.stringify(more)) : ''}`); if (!ok) fails++; };
const until = async (page, fn, arg, ms = 15000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_) { return false; } };

(async () => {
  const h = await startHatiWithMail(); await W.seedRound7(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const us = await browser.newPage({ viewport: { width: 1440, height: 780 } });
  await us.goto(h.base + '/', { waitUntil: 'networkidle' });
  await us.fill('#li-email', 'admin@example.co.ke'); await us.fill('#li-pass', 'adminpassword1'); await us.click('#li-go');
  await until(us, () => typeof caGo === 'function' && typeof currentUser === 'function' && !!currentUser() && !!getContract('MK-IT'), null, 40000);
  await us.evaluate(W.R7_IN_PAGE);
  await us.evaluate(async () => { state.settings = state.settings || {}; state.settings.outsideLook = { on: true }; await saveSettings(); });
  h.mail.reset();
  /* our answers to their round, sent to Erik by email — WITHOUT the sender's new-look flag */
  const tok = await us.evaluate(async () => {
    const c = getContract('MK-IT'); if (window.ensureFull) await ensureFull(c);
    const cls = negoClauseList(c).filter(x => x && x.clauseId && x.clauseId !== 'front');
    const by = re => cls.find(x => re.test((typeof clauseLabel === 'function' ? clauseLabel(x) : '') + ' ' + (x.headingText || '')));
    const pay = by(/Payment/), lia = by(/Limitation/);
    if (pay) await negoEditClause(c, pay.clauseId, '<p>Customer shall pay each correct invoice within 45 days of receipt. Interest on late payment runs at the Central Bank rate plus two per cent from the due date.</p>', { side: 'owner', author: 'Amina Otieno' });
    if (lia) await negoEditClause(c, lia.clauseId, '<p>Each Party\'s total liability under this agreement shall not exceed nine (9) months of Charges paid or payable in the year the claim arises.</p>', { side: 'owner', author: 'Amina Otieno' });
    if (window.persist) await persist(c); if (window.flushSaves) await flushSaves();
    const payload = buildSharePayload(c, null, { org: FIRST_PARTY, name: 'Amina Otieno' }, { purpose: 'negotiate' });
    const r = await api('shares', 'POST', { payload, channel: 'email', purpose: 'negotiate', durable: true, expiryDays: 30, recipient: { name: 'Erik Lindqvist', email: 'erik@parcelway.example' } });
    return r && (r.token || (r.share && r.share.token));
  });
  const invite = h.mail.sent.find(m => m.to === 'erik@parcelway.example');
  /* the reminder, while the link still waits on them */
  h.mail.reset();
  await us.evaluate(async t => { await api('shares/' + t + '/resend', 'POST', {}); }, tok);
  const rem = h.mail.sent.find(m => m.to === 'erik@parcelway.example');
  const theirs = async (w = 1440, hh = 780) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: hh } })).newPage();
    p.on('pageerror', e => console.log('PAGE ERROR', String(e).slice(0, 200)));
    await p.goto(h.base + '/#share=t:' + tok, { waitUntil: 'networkidle' });
    await until(p, () => !!document.getElementById('pt-tab-redlines'), null, 20000);
    return p;
  };
  const p = await theirs();
  await p.click('#pt-tab-redlines');
  await until(p, () => document.querySelectorAll('.pol-note').length >= 2 && !!document.querySelector('#rl-side .rl-card'), null, 15000);

  /* 1 */
  try {
    const S = await p.evaluate(() => { const side = document.getElementById('rl-side'); const r = side && side.getBoundingClientRect();
      return { cards: document.querySelectorAll('#rl-side .rl-card').length, shown: !!(side && getComputedStyle(side).display !== 'none' && r.width > 300 && r.left > innerWidth / 2),
        tabs: [...document.querySelectorAll('.pol-side-hd [data-pol-face], .pol-side-hd [data-pt-where-notes]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
        road: document.querySelectorAll('.pol-road li').length }; });
    /* RE-POINTED 12 Nov 2026 (owner, reviewing their white page: "Fix 1 and 2"): the panel's head is Redlines · Notes —
       Where we are is the page's own top tab, not a second door here — and Redlines carries no number of its own */
    /* RE-POINTED 22 Nov 2026 (the P-44 review, the owner's picked drawing "the other side's page, the Legora + Stripe way":
       the panel's head is Changes · Notes, each with its count; still no second Where we are) */
    check('1 · Redlines: our cards in the right-hand panel under Changes · Notes (no second Where we are); a road of four stops',
      S.cards >= 2 && S.shown && S.tabs.length === 2 && /^Changes \d+$/.test(S.tabs[0]) && /^Notes\b/.test(S.tabs[1]) && S.road === 4, S);
  } catch (e) { check('1', false, String(e).slice(0, 200)); }

  /* 2 */
  try {
    await p.evaluate(() => { const c = document.querySelectorAll('#rl-side .rl-card')[1]; if (c) c.click(); }); await p.waitForTimeout(500);
    const a = await p.evaluate(() => { const card = document.querySelectorAll('#rl-side .rl-card')[1]; const id = card && card.getAttribute('data-nego-card');
      return { cardLit: !!(card && card.classList.contains('is-linked')), noteLit: !!document.querySelector(`.pol-note.is-linked[data-pol-note="${id}"]`) }; });
    await p.evaluate(() => { const t = document.querySelector('.pol-note .pol-nt-t'); if (t) t.click(); }); await p.waitForTimeout(500);
    const b = await p.evaluate(() => { const n = document.querySelector('.pol-note'); const id = n && n.getAttribute('data-pol-note');
      return { cardLit: !!document.querySelector(`#rl-side .rl-card.is-linked[data-nego-card="${id}"]`), noteLit: !!(n && n.classList.contains('is-linked')) }; });
    check('2 · a card and its note are lit together, from the card and from the note', a.cardLit && a.noteLit && b.cardLit && b.noteLit, { a, b });
  } catch (e) { check('2', false, String(e).slice(0, 200)); }

  /* 3 */
  try {
    /* RE-POINTED 2 Dec 2026 (owner, fix 12: "land on the page and edit just like on a word document … press save"):
       their Counter opens the clause ON THE PAPER, no clause page and so no trail; Save beside it files it */
    await p.evaluate(() => { const b = [...document.querySelectorAll('.pol-note [data-pol-act="counter"]')][1]; if (b) b.click(); });
    const BOX = '#pt-nego .rl-paper .rl-inline-box[contenteditable="true"]';
    const up = await until(p, s => !!document.querySelector(s), BOX, 10000);
    const trail = up ? await p.evaluate(s => { const sec = document.querySelector(s).closest('[data-nego-working]');
      return { page: !!document.getElementById('clause-editor'), jambo: /Jambo/.test(sec ? sec.textContent : '') }; }, BOX) : null;
    /* 9a · the clause's name is shown, not typed, on their seat (they may not rename our clause); the words go in the wording */
    const headTyped = await p.evaluate(s => { const sec = document.querySelector(s) && document.querySelector(s).closest('[data-nego-working]');
      const h = sec && sec.querySelector('.rl-clause-h'); return !!(h && h.isContentEditable); }, BOX);
    const box = await p.$(BOX);
    const boxId = box ? 'inline' : null;
    if (box){ await box.click(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Seven months is our limit.'); }
    /* Save beside the clause; a spell list may stand first, and its "Save as written" files */
    for (let i = 0; i < 3 && await p.$(BOX); i++){
      await p.click('#pt-nego [data-rl-inline="save"]').catch(() => {});
      await until(p, s => !document.querySelector(s) || !!document.querySelector('#pt-nego .rl-inline-spell .sp-row'), BOX, 5000);
    }
    /* RE-POINTED 24 Nov 2026 (owner: "Just file and move on"): Save files and asks nothing — no drawer pinned; their
       team's notes are opened from their own Notes, as any time */
    await p.waitForTimeout(1500);
    const asked = await p.evaluate(() => !!document.querySelector('#pt-notes .rl-np-pin'));
    await p.evaluate(() => { try { window.portalOpenNotes(); } catch (_){} });
    const open = !asked && await until(p, () => { const d = document.getElementById('pt-notes'); return !!(d && d.classList.contains('open')); }, null, 10000);
    const D = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('#pt-notes :is(.rl-np-tab, .rl-np-room)')].map(t => t.textContent.replace(/\s+/g, ' ').trim()),
      pinRooms: [...document.querySelectorAll('#pt-notes [data-rl-np-pin-room]')].map(b => b.textContent.trim()),
      codes: /\bCHG-\d+/.test((document.getElementById('pt-notes') || {}).innerText + ' ' + (document.getElementById('toast-root') || {}).innerText) }));
    check('3 · Counter opens their clause on the paper, no clause page and no Jambo; Save asks nothing, and their Notes has two rooms; no change code',
      /* RE-POINTED 22 Nov 2026 (P-44 review, as drawn: the rooms read "With Highland · Your team", the other side's first;
         since 1 Dec 2026 the drawer lands in the room shared with us; 4 below chooses their team's room first) */
      up && !!trail && !trail.page && !trail.jambo && open && D.tabs.length === 2 && D.tabs.some(t => /your team/i.test(t)) && !D.codes, { trail, D });
    /* 4 · their team's note — RE-POINTED 1 Dec 2026 (beta test: their first note had gone to their own team, never to
       us): the drawer now lands in the room shared with us, so a note for their team is written after choosing
       "Your team only" */
    await p.evaluate(() => { const b = [...document.querySelectorAll('#pt-notes [data-rl-np-room]')].find(x => /team only/i.test(x.textContent)); if (b) b.click(); });
    await p.waitForTimeout(300);
    const ta = await p.$('#pt-notes .rl-np-in');
    if (ta){ await ta.fill('Sofia, I have countered at seven.'); await p.click('#pt-notes .rl-np-send, #pt-notes [data-rl-chat-send]'); await p.waitForTimeout(1500); }
    const mine = await p.evaluate(async t => { const r = await fetch('api/shares/' + t); const j = await r.json(); return (j.messages || []).map(m => m.side + ':' + m.body); }, tok);
    const ours = await us.evaluate(async () => { const r = await api('contracts/MK-IT/messages'); return (r.messages || []).map(m => m.side + ':' + m.body); });
    const waiting = await us.evaluate(async () => { const r = await api('messages/waiting'); return (r.items || []).length; });
    check('4 · their team\'s note travels on their link, and never reaches our seat or the waiting count',
      mine.some(x => /^their-team:Sofia/.test(x)) && !ours.some(x => /Sofia/.test(x)) && waiting === 0, { mine, ours, waiting });
    await p.evaluate(() => { try { portalNotesClose(); } catch (_){} });
    await until(p, () => /Seven months is our limit/.test(document.body.innerText), null, 8000);
    const paper = await p.evaluate(() => ({ fmt: [...document.querySelectorAll('.nego-note.fmt')].filter(e => e.offsetParent).length, words: /Seven months is our limit/.test(document.body.innerText) }));
    check('9a · their clause on the paper: the name is shown, not a box; what they type lands in the wording, never "Formatting only"',
      !headTyped && boxId === 'inline' && paper.words && paper.fmt === 0, { headTyped, boxId, paper });
  } catch (e) { check('3/4', false, String(e).slice(0, 200)); }

  /* 5 */
  try {
    await until(p, () => !!document.querySelector('.pol-note [data-pol-act="accept"]'), null, 8000);
    await p.evaluate(() => { const b = document.querySelector('.pol-note [data-pol-act="accept"]'); if (b) b.click(); }); await p.waitForTimeout(800);
    await p.click('#pol-send');
    const face = await until(p, () => !!document.getElementById('pol-send-msg'), null, 6000);
    const lines = await p.evaluate(() => [...document.querySelectorAll('.pol-send-list li')].map(l => l.textContent.trim()));
    /* 9b · each line of what goes stays on ONE line across the panel, never squeezed into a narrow column */
    const fit = await p.evaluate(() => [...document.querySelectorAll('.pol-send-list li')].map(li => { const v = li.querySelector('.pol-o-v') || li;
      const lh = parseFloat(getComputedStyle(v).lineHeight) || 18; return { w: Math.round(v.getBoundingClientRect().width), li: Math.round(li.getBoundingClientRect().width), lines: Math.round(v.getBoundingClientRect().height / lh) }; }));
    check('9b · Send back: each line of what goes on one line, as wide as the panel', fit.length >= 1 && fit.every(x => x.lines === 1 && x.w >= x.li - 2), fit);
    await p.fill('#pol-send-msg', 'Amina, we take your payment terms.');
    await p.click('#pol-send-go');
    const sent = await until(p, () => /sent to/i.test((document.getElementById('toast-root') || {}).innerText || ''), null, 8000);
    check('5 · Send back stands in the panel — what goes, a message, one button — and sends', face && lines.length >= 1 && sent, { face, lines, sent });
  } catch (e) { check('5', false, String(e).slice(0, 200)); }

  /* 6 */
  try {
    await p.click('#pt-hist'); await until(p, () => !!document.querySelector('.pol-hist-t'), null, 8000);
    const Hs = await p.evaluate(() => ({ cols: [...document.querySelectorAll('.pol-hist-t th')].map(t => t.textContent.trim()),
      rows: document.querySelectorAll('.pol-hist-t tbody tr[data-pol-h]').length, codes: /#?CHG-\d+|owner side/i.test(document.getElementById('pt-hist-pane').innerText),
      /* RE-POINTED (P-44): the chips (All first), the two switches, and the wall line under the table */
      chips: [...document.querySelectorAll('.pol-hist [data-pol-h-k]')].map(b => b.getAttribute('data-pol-h-k')),
      sw: [...document.querySelectorAll('.pol-hist [data-pol-h-sw]')].map(b => b.getAttribute('data-pol-h-sw')),
      wall: !!document.querySelector('.pol-hist .pol-h-wall') }));
    await p.click('#pt-tab-where'); await p.waitForTimeout(600);
    /* RE-POINTED 22 Nov 2026 (P-44 review, as drawn): the page views are .pol-where and .pol-sign, drawn flat */
    const whereBox = await p.evaluate(() => { const c = document.querySelector('#pt-where-pane :is(.ds-card, .pol-where)'); const cs = c && getComputedStyle(c); return cs ? cs.borderTopWidth + ' ' + cs.boxShadow : 'none'; });
    await p.click('#pt-tab-signing'); await p.waitForTimeout(600);
    const signBox = await p.evaluate(() => { const c = document.querySelector('#pt-sign-pane :is(.ps-side, .pol-sign)'); const cs = c && getComputedStyle(c); return cs ? cs.borderTopWidth + ' ' + cs.boxShadow : 'none'; });
    check('6 · History is our table, no change codes; Where we are and Signing are page views, nothing boxed',
      Hs.cols.join('|') === 'Time|Who|What happened|Kind|Outcome' && Hs.chips[0] === 'all' && Hs.sw.join('|') === 'w|n' && Hs.wall && Hs.rows >= 2 && !Hs.codes && /^0px none$/.test(whereBox) && /^0px none$/.test(signBox), { Hs, whereBox, signBox });
  } catch (e) { check('6', false, String(e).slice(0, 200)); }
  await p.context().close();

  /* 7 */
  try {
    await us.evaluate(async () => { state.settings.linkCode = { on: true }; await saveSettings(); });
    const tokC = await us.evaluate(async () => { const c = getContract('MK-IT');
      const payload = buildSharePayload(c, null, { org: FIRST_PARTY, name: 'Amina Otieno' }, { purpose: 'negotiate' });
      const r = await api('shares', 'POST', { payload, channel: 'email', purpose: 'negotiate', expiryDays: 30, recipient: { name: 'Erik Lindqvist', email: 'erik2@parcelway.example' } });
      return r && (r.token || (r.share && r.share.token)); });
    h.mail.reset();
    const cp = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
    await cp.goto(h.base + '/#share=t:' + tokC, { waitUntil: 'networkidle' });
    await until(cp, () => !!document.getElementById('pt-code-in'), null, 10000); await cp.waitForTimeout(1200);
    const codeScreen = await cp.evaluate(() => !!document.querySelector('.pt-code-out .pnl-bar'));
    const code = h.mail.sent.find(m => /code/i.test(m.subject));
    const tokS = await us.evaluate(async () => { const c = getContract('MK-IT');
      const r = await api('shares', 'POST', { payload: buildSharePayload(c, null, { org: FIRST_PARTY, name: 'Amina Otieno' }, { purpose: 'status' }), channel: 'link', purpose: 'status', recipient: { name: 'Erik Lindqvist', email: 'erik@parcelway.example' } });
      return r && (r.token || (r.share && r.share.token)); });
    await cp.goto(h.base + '/deal/' + tokS, { waitUntil: 'networkidle' });
    const status = await cp.evaluate(() => /A read-only page from/.test(document.body.innerText));
    await cp.context().close();
    check('7 · the invitation is the drawn letter without the sender\'s new look; the reminder is a letter; the code opens the link; the code screen and the status page wear the black bar',
      !!(invite && invite.body.html && /^Dear Erik,/.test(invite.text)) && !!(rem && rem.body.html && /is waiting for you$/.test(rem.subject) && /Kind regards/.test(rem.text))
        && !!(code && /to open/.test(code.subject) && !/to sign this contract/.test(code.text)) && codeScreen && status,
      { invite: invite && invite.subject, rem: rem && rem.subject, code: code && code.subject, codeScreen, status });
  } catch (e) { check('7', false, String(e).slice(0, 200)); }

  /* 8 */
  try {
    const ph = await theirs(390, 844);
    await ph.waitForTimeout(800);
    const sx = await ph.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('8 · the phone: nothing moves sideways', sx <= 0, { sx });
    await ph.context().close();
  } catch (e) { check('8', false, String(e).slice(0, 200)); }

  await browser.close(); await h.stop();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
