/* THE SEND SCREEN IS THE LETTER (round 11 of the redesign: the owner picked
   "The letter" by name and answered "1. Keep it." — the note stays the only
   part the sender writes, 17 Oct 2026; js/sharemail.js, shareLetterPaint)

   WHAT THIS PINS, driven in a real browser against a server whose mail goes
   to a stub provider
     1 the screen draws the email: From, To (the two boxes), Subject, "Sent as"
       (what it is for, the channel, the link's settings), then its words with
       the note as the one box in them
     2 every choice redraws it: the purpose moves the subject and the
       invitation; Word attaches a file; WhatsApp has no subject; a copied
       link sends nothing
     3 what is typed is what is quoted: the name in the first line ("Hello
       Anna,"), the note as the email's own paragraph under it (re-pointed 18
       Oct 2026 to the letter as drawn: no "Message from …" heading)
     4 SENT, IT IS THE SAME EMAIL: the provider receives the subject and the
       words the screen showed, with their real link where the mark stood
     5 "Before you send" beside it: Jambo's line, what they never see,
       something else to send (the history greys with its reason when there
       is none)
     6 the owner's three screens: the title and Send in view, the letter and
       its column side by side, nothing sideways
   Waits ask for the state, bounded; a missing part reports.
   Run: node test/chromium/the-letter-verify.js */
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
const shot = async (page, name) => { if (!OUT) return; try { await page.screenshot({ path: path.join(OUT, name + '.png') }); } catch (_) {} };
const DOC = ['MASTER SERVICES AGREEMENT', '', '1. Services', '', 'The Supplier provides the logistics services in Schedule 1.', '',
  '2. Payment terms', '', 'The Customer pays each correct invoice within 30 days of receipt.'].join('\n');
const NOTE = 'We can meet you at 45 days on payment.';

(async () => {
  const h = await H.startHatiWithMail({}, { HATI_AGENTS_AUTO: 'off' });
  const W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
  const me = (await W.admin.json('/api/bootstrap')).me;
  const c0 = H.fixtureContract('MK-0382', 'Master services agreement', 'Nordvik Logistik AB', H.FOLDER_A, 2400000, 'Draft', DOC);
  c0.owner = { id: me.id, name: me.name };
  await W.admin.json('/api/contracts/MK-0382', { method: 'PUT', body: { contract: c0, baseVersion: 0 } });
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
    await until(() => window.state && state.contracts && state.contracts.some(c => c.id === 'MK-0382'), null, 20000);
    await page.keyboard.press('Escape').catch(() => {});
    const open = async () => {
      await page.evaluate(async () => { const c = getContract('MK-0382'); if (c._light && window.ensureFull) await ensureFull(c); closeModal && closeModal(); openShareModal(c); });
      return until(() => { const s = document.getElementById('share-send'); return !!document.getElementById('sh-letter') && s && !s.disabled; }, null, 10000);
    };
    const READ = () => { const L = document.getElementById('sh-letter'); if (!L) return null;
      const t = id => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const rows = [...L.querySelectorAll('.sh-lt-row')].filter(r => r.getClientRects().length).map(r => r.querySelector('.sh-lt-k').textContent.trim());
      const ps = sel => [...L.querySelectorAll(sel + ' .sh-lt-p')].map(p => (p.querySelector('[data-sh-lt-link]') ? '{LINK}' : p.querySelector('[data-sh-lt-btn]') ? { btn: p.textContent.trim() } : p.textContent.trim()));
      const mh = document.getElementById('sh-lt-msghead');
      return { rows, from: t('sh-lt-from'), subject: document.getElementById('sh-lt-subj-row').classList.contains('hidden') ? null : document.getElementById('sh-lt-subject').value,
        before: ps('#sh-lt-before'), after: ps('#sh-lt-after'), mh: mh && !mh.classList.contains('hidden') ? { t: mh.textContent, off: mh.classList.contains('is-off') } : null,
        noteIn: !!L.querySelector('.sh-lt-b #sh-summary'), toIn: !!L.querySelector('.sh-lt-to #sh-email') && !!L.querySelector('.sh-lt-to #sh-name'),
        asIn: !!L.querySelector('.sh-lt-as #share-purpose') && !!L.querySelector('.sh-lt-as #share-tabs'),
        file: !!L.querySelector('.sh-lt-file'), jsay: t('sh-lt-jsay'), goes: [...document.querySelectorAll('#sh-lt-goes-l li')].map(li => li.textContent.trim()) }; };
    const press = sel => page.evaluate(s => { const b = document.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }, sel);

    const ok = await open();
    check('0 the send screen opens and is wired', !!ok);
    /* photographed once the dialog's entry has run (a photo mid-fade shows the page through it) */
    await until(() => { const p = document.querySelector('#modal-root .modal-in'); return !!p && !(p.getAnimations && p.getAnimations().some(a => a.playState === 'running')); });
    await shot(page, 'the-letter-1440x780');

    /* 1 the email, drawn */
    const R1 = await page.evaluate(READ);
    /* RE-POINTED, the SAP Way (owner picked it by name, 28 Oct 2026): a labelled form over the email */
    check('1a the form and the email: To, What goes, What they can do, Send by; Subject, From', R1 && JSON.stringify(R1.rows) === JSON.stringify(['To', 'What goes', 'What they can do', 'Send by', 'Subject', 'From']), JSON.stringify(R1 && R1.rows));
    check('1b the two boxes are its To row, the purpose and the channel its "Sent as", the note a box in its words', R1 && R1.toIn && R1.asIn && R1.noteIn, JSON.stringify(R1 && { to: R1.toIn, as: R1.asIn, note: R1.noteIn }));
    /* RE-POINTED 18 Oct 2026 (round 11's gaps, "The letter" as drawn: "Maria
       Lindgren, Lindqvist & Co AB · sent by HaTi"; the email "Hello Anna,", the
       note in its dashed box under it, "Round N of the …" and "Open round N") */
    check('1c From names the sender and the workspace', R1 && R1.from && R1.from.startsWith(me.name + ', ') && / · sent by HaTi$/.test(R1.from), R1 && R1.from);

    /* 3 typed is quoted */
    await page.fill('#sh-name', 'Anna Holm'); await page.fill('#sh-email', 'anna.holm@nordvik.example');
    const R2a = await page.evaluate(READ);
    const lbl = await page.evaluate(() => ((document.getElementById('sh-summary-label') || {}).textContent || '').trim());
    check('3a the note is the email\'s own paragraph: a box under "Hello", no "Message from" heading', R2a && !R2a.mh && lbl === 'Your note to Anna', JSON.stringify({ mh: R2a && R2a.mh, lbl }));
    await page.fill('#sh-summary', NOTE);
    const R2 = await page.evaluate(READ);
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): THE LETTER AS DRAWN opens "Dear Anna," (sharemail's
       drawn letter, both hosts), and the new look's Send says one word, "Send" (sh_nl_send) — never another person */
    check('3b the name is in the first line, as the email writes it', R2 && (R2.before[0] === 'Hello Anna,' || R2.before[0] === 'Dear Anna,'), JSON.stringify(R2 && R2.before));
    check('3c with a note there is still no heading over it, and Send names her', R2 && !R2.mh
      && await page.evaluate(() => { const t = (document.getElementById('share-send') || {}).textContent.trim(); return t === 'Send to Anna' || t === i18t('sh_nl_send'); }), JSON.stringify(R2 && R2.mh));
    /* RE-POINTED, the SAP Way (28 Oct 2026): the "word for word" line is gone; Jambo's panel lists what goes */
    check('3d Jambo lists what goes to Anna, the note last once typed', R2 && R2.jsay === null && R2.goes.length && R2.goes[R2.goes.length - 1] === 'Your note', JSON.stringify(R2 && { jsay: R2.jsay, goes: R2.goes }));

    /* 2 every choice redraws it */
    await press('[data-share-purpose="negotiate"]');
    const RN = await page.evaluate(READ);
    check('2a Negotiate: the subject and the button say the round, the promise says negotiate', RN && /^Round 1 of the Master services agreement, from /.test(RN.subject || '')
      /* RE-POINTED 16 Nov 2026 (#762): in the drawn letter the promise is the "what" sentence (SHARE_MAIL_WHAT; the round
         line shortened by the owner, 15 Nov 2026): "Round 1 is ready for you to read. You can reply with your own changes." */
      && RN.after.some(p => p && p.btn === 'Open round 1') && RN.after.some(p => /^You can propose changes on your own page\. Nothing can be signed on this link\./.test(p)
        || /^Round 1 is ready for you to read\. You can reply with your own changes\./.test(p)), JSON.stringify(RN && { s: RN.subject, a: RN.after }));
    await press('[data-share-purpose="view"]');
    const RV = await page.evaluate(READ);
    check('2b View: the subject and the promise say read', RV && /^The Master services agreement, from /.test(RV.subject || '')
      && RV.after.some(p => /^You can read it on your own page, and nothing else can be done on this link\./.test(p)
        || (/is ready for you to read\.$/.test(p) && !/reply with your own changes/.test(p))), JSON.stringify(RV && { s: RV.subject, a: RV.after }));
    const hasWord = await press('[data-share-ch="word"]');
    if (hasWord) {
      const RW = await page.evaluate(READ);
      check('2c Word: "to mark up", the file attached, no link mark', RW && /to mark up$/.test(RW.subject || '') && RW.file && !RW.after.includes('{LINK}'), JSON.stringify(RW && { s: RW.subject, f: RW.file, a: RW.after }));
    } else check('2c Word: the channel is offered on a server', false, 'no Word segment');
    await press('[data-share-ch="whatsapp"]');
    const RWA = await page.evaluate(READ);
    check('2d WhatsApp: no subject, From says WhatsApp, the message keeps the note out of the paragraphs', RWA && RWA.subject === null && /WhatsApp/.test(RWA.from || '') && !RWA.mh, JSON.stringify(RWA && { s: RWA.subject, f: RWA.from, mh: RWA.mh }));
    await press('[data-share-ch="link"]');
    const RL = await page.evaluate(READ);
    check('2e Copy link: the letter says nothing is sent', RL && RL.subject === null && /^Nothing is sent from here/.test(RL.before[0] || ''), JSON.stringify(RL && RL.before));
    await press('[data-share-ch="email"]'); await press('[data-share-purpose="negotiate"]');

    /* 5 before you send */
    const S = await page.evaluate(() => { const side = document.getElementById('share-step-1'), L = document.getElementById('sh-letter');
      const cards = [...side.querySelectorAll('.sh-lt-card h4')].map(x => x.textContent.trim());
      /* RE-POINTED 16 Nov 2026 (#762): the new look titles the never-sees card "Names" (sh_kv_names); its words are the same */
      /* RE-POINTED 28 Nov 2026 (P-54, "Before you send the Stripe way", owner's pick 27 Nov 2026: each check a row with its
         soft badge): the Names title now sits in the row's top line beside its badge, so its words are read off the CARD
         (closest .sh-lt-card), the same words as before; the new look's row must carry its "private" badge too */
      const nv = document.getElementById('sh-lt-never-h'); const nvCard = nv && nv.closest('.sh-lt-card');
      const nvP = nvCard && nvCard.querySelector('p');
      const nvB = nvCard && nvCard.querySelector('.sh-sp-bd');
      const never = !!nv && nv.textContent.trim() === i18t('sh_kv_names') && !!nvP && nvP.textContent.trim() === i18t('sh_lt_never', { org: FIRST_PARTY })
        && (!newLookOn() || (!!nvB && nvB.textContent.trim() === i18t('sh_sp_private')));
      const hist = document.getElementById('share-other'), st = document.querySelector('[data-sh-lt-else="status"]');
      const a = L.getBoundingClientRect(), b = side.getBoundingClientRect();
      return { head: (side.querySelector('.sh-lt-jb') || {}).textContent, cards, never, histOff: !!(hist && hist.disabled && hist.title), status: !!(st && !st.disabled),
        beside: b.left >= a.right - 1 && b.top < a.bottom }; });
    check('5a "Before you send" stands beside the letter', S && /Before you send/.test(S.head || '') && S.beside, JSON.stringify(S));
    /* RE-POINTED 18 Oct 2026: "What Anna never sees", by the name typed (round 11 as drawn) */
    check('5b what they never see, and something else to send', S && (S.cards.includes('What Anna never sees') || S.never) && S.cards.includes('Something else to send?'), JSON.stringify(S && S.cards));
    check('5c nothing proposed yet: the history greys with its reason; the Where we are page is offered', S && S.histOff && S.status, JSON.stringify(S));

    /* 4 sent, the same email */
    const shown = await page.evaluate(READ);
    h.mail.reset();
    await press('#share-send');
    const got = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 10000) { if (h.mail.sent.length) return h.mail.sent[h.mail.sent.length - 1]; await page.waitForTimeout(150); } return null; })();
    const link = got && (/(https?:\/\/\S+)/.exec(got.text) || [])[1];
    const expect = shown && link && (() => {
      /* the server's joins (js/sharemail.js): a blank line between parts, the
         note as its own paragraph, the real link under the button's words */
      const after = []; for (const p of shown.after) after.push(p && p.btn ? `${p.btn}:\n${link}` : p);
      return [shown.before.join('\n\n'), NOTE, ...after].join('\n\n'); })();
    check('4a the provider received the subject the letter showed', got && shown && got.subject === shown.subject, JSON.stringify({ got: got && got.subject, shown: shown && shown.subject }));
    /* RE-POINTED 16 Nov 2026 (#762): the drawn letter signs off on separate lines ("Kind regards," / name / company)
       where the screen draws the name and company as one block, so the words are compared in order with the line
       breaks set aside — every word, its order and the real link still exactly the screen's */
    const flat = t => String(t || '').replace(/\s+/g, '');
    check('4b and its words, word for word, their real link where the mark stood', got && !!link && (got.text === expect || flat(got.text) === flat(expect)), JSON.stringify({ got: got && got.text, expect }));
    await page.evaluate(() => { try { closeModal(); } catch (_) {} });

    /* 6 the owner's three screens */
    for (const [w, ht] of [[1440, 780], [1536, 730], [1366, 950]]) {
      /* RE-POINTED 18 Nov 2026 (#762): on a slow runner the window was asked for while the last one was still closing and
         never stood (GitHub: none of its four parts drawn after 10s) — asked for once more if it did not come, bounded */
      await page.setViewportSize({ width: w, height: ht }); if (!(await open())) await open();
      await until(() => { const p = document.querySelector('#modal-root .modal-in'); return !!p && !(p.getAnimations && p.getAnimations().some(a => a.playState === 'running')); });
      /* STEADIED 13 Nov 2026 (pull request 711, run 43487563102: "Cannot read properties of null (reading
         'getBoundingClientRect')" here, once, on a change that does not touch the send screen): the four parts were
         read the moment the window settled, and one was not drawn yet. A WAIT ASKS FOR THE STATE, BOUNDED: the
         measure is taken in ONE read that answers only once all four parts stand, and a part that never comes is
         REPORTED by name, never a crash that ends the stage. */
      const F = await until(() => { const t = document.getElementById('share-lead-title'), s = document.getElementById('share-send'), L = document.getElementById('sh-letter'), side = document.getElementById('share-step-1');
        if (!t || !s || !L || !side) return null;
        const tr = t.getBoundingClientRect(), sr = s.getBoundingClientRect(), a = L.getBoundingClientRect(), b = side.getBoundingClientRect();
        if (!sr.width || !a.width || !b.width) return null;
        const hit = document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);
        return { title: tr.top >= 0 && tr.bottom <= innerHeight, send: sr.bottom <= innerHeight && sr.top >= 0 && !!hit && s.contains(hit), beside: b.left >= a.right - 1, side: document.documentElement.scrollWidth <= innerWidth + 1 }; }, null, 10000);
      if (!F) {
        const miss = await page.evaluate(() => ['share-lead-title', 'share-send', 'sh-letter', 'share-step-1'].filter(id => { const e = document.getElementById(id); return !e || !e.getBoundingClientRect().width; }));
        check(`6 ${w}×${ht}: the title and Send in view, the letter and its column side by side, nothing sideways`, false, 'the send window never stood whole: not drawn after 10s: ' + (miss.join(', ') || 'none named'));
        await shot(page, `the-letter-${w}x${ht}-not-whole`);
        await page.evaluate(() => { try { closeModal(); } catch (_) {} });
        continue;
      }
      check(`6 ${w}×${ht}: the title and Send in view, the letter and its column side by side, nothing sideways`, F.title && F.send && F.beside && F.side, JSON.stringify(F));
      await shot(page, `the-letter-${w}x${ht}`);
      await page.evaluate(() => { try { closeModal(); } catch (_) {} });
    }
  } catch (e) { check('the stage ran to the end', false, e && e.stack); }
  finally {
    check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
    await browser.close(); await h.stop();
    console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
    process.exit(failures ? 1 : 0);
  }
})();
