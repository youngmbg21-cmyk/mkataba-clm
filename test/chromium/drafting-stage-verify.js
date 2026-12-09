/* Chromium verification: A CONTRACT'S STAGE FOLLOWS WHAT WAS DONE TO IT.
   ============================================================
   Owner-reported 23 Aug 2026: a contract negotiated for a week, with the
   counterparty signalling they were ready to sign, still read "Drafting" at the
   top of its own page. Two faults pulling opposite ways — nothing promoted on
   the commonest send, and opening a different negotiation demoted the one you
   left. f241 pins what the code says; this file drives it.

   WHY A BROWSER, and it is not a preference. `contractLeavesDrafting` cannot be
   reached in a node test at all: buildWorld deliberately never loads the shell
   (f215's rule), and MEASURED on a built world the function is `undefined`,
   because world.js stands its own logAudit and todayStr in for core.js's. And
   the promotion only happens at the end of a REAL send — a link minted against
   a real server, a payload posted, record() reached. There is nowhere else that
   journey exists.

   THE STAGING IS THE CAREFUL PART. A first round has no standing link to
   refresh, so counterpartyContact must resolve from the RECORD — hence the
   address written on the contract before the press. That is the honest shape of
   the reported case: a contract drafted from the wizard, a counterparty typed
   on Key terms, and every round thereafter published from the negotiation page
   without the share dialog ever being opened.

   Run: node test/chromium/drafting-stage-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHatiWithMail, seedWorkspace, fixtureContract } = require('../helpers');

/* THE REPORTED SCALE, seeded rather than assumed. The standard world holds two
   live contracts; the fault was about a book of eighteen, where clicking
   through them demoted them one press at a time. Six is enough to show a walk
   and cheap enough to stage. */
const FOLDER_A = 'proc', FOLDER_B = 'sales';
const BOOK = [
  { ...fixtureContract('MK-A1', 'Refined Sugar Supply', 'Kalimo Sugar', FOLDER_A, 48000000, 'Signed'),
    counterpartyEmail: 'procurement@kalimo.co.ke' },
  fixtureContract('MK-A2', 'Raw Milk Collection', 'Nandi Dairy', FOLDER_A, 36000000, 'Under Review'),
  fixtureContract('MK-B2', 'Retail Supply — Coast', 'Navira Supermarkets', FOLDER_B, 78000000, 'Under Review'),
  fixtureContract('MK-C1', 'Co-Packing — Juno', 'Juno Limited', FOLDER_B, 40000000, 'Under Review'),
  fixtureContract('MK-C2', 'Packaging Supply', 'Juno Limited', FOLDER_A, 12000000, 'Under Review'),
  fixtureContract('MK-C3', 'Warehousing — AWL', 'Aerion Worldwide', FOLDER_B, 2500000, 'Under Review'),
  fixtureContract('MK-C4', 'Equipment Lease', 'Juno Limited', FOLDER_A, 9000000, 'Under Review'),
];

const OUT = path.join(__dirname, 'shots', 'drafting-stage');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + JSON.stringify(detail) : ''}`);
};
const pause = ms => new Promise(r => setTimeout(r, ms));

/* STEP 7 (the overnight work order): the Contracts page is Home's Contracts
   place; this check reads its List (regPlaceSet({ show: 'list' }) before
   setView('register'), which lands there). */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  /* EMAIL ON (re-pointed 9 Oct 2026, owner's decision D1: with no email set
     up a send is QUEUED — the contract does not leave Drafting and the turn is
     not handed over until it really goes). This file asks what a send that
     REACHES them does to the stage, so the mail stub stands in for the
     provider; the email-off half is sent-means-sent-verify's. */
  const h = await startHatiWithMail();
  await seedWorkspace(h, { contracts: BOOK });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await pause(600);
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await pause(2400);

    /* ============================================================
       1 · PUBLISHING A ROUND TAKES A CONTRACT OUT OF DRAFTING
       ============================================================ */
    const staged = await page.evaluate(async () => {
      const c = state.contracts.find(x => x.status !== 'Signed' && x.status !== 'Declined');
      await ensureFull(c);
      /* THE REPORTED SHAPE: a draft with a counterparty on the record and no
         share link yet, negotiated from the negotiation page alone. */
      c.status = 'Draft';
      c.counterparty = c.counterparty || 'Juno Limited';
      c.counterpartyEmail = 'deals@juno.example';
      negoInit(c);
      const cl = negoClauseList(c);
      /* FIXTURE, 3 Dec 2026 (the owner's fix brief from user testing, 2 Dec 2026, #2: "a template's example number is a
         hint on a draft, never a value"): a built-in template's paper on a DRAFT no longer prints its example figures, so
         clause 1 may carry no number to raise — the edit then changed nothing and the funnel filed nothing (no-op), and
         Send all had nothing to send. The change is now one the paper really takes: the figure raised where there is one,
         else a sentence added to the clause */
      const was = cl[0].bodyHtml || '';
      let body = was.replace(/\b(\d[\d,]*)\b/, m => String(+String(m).replace(/,/g, '') + 500));
      if (body === was) body = /<\/p>\s*$/.test(was) ? was.replace(/<\/p>\s*$/, ' The volumes are reviewed each year.</p>') : was + '<p>The volumes are reviewed each year.</p>';
      await negoEditClause(c, cl[0].clauseId, body,
        { author: 'Amina Otieno', side: 'owner', why: 'Matches this year’s volumes.' });
      persist(c); await flushSaves();
      return { id: c.id, status: c.status, unsent: (window.negoUnsentAsks ? negoUnsentAsks(c, 'owner') : []).length };
    });
    check('1a staged: a real draft with a change on the table',
      staged.status === 'Draft' && staged.unsent > 0, staged);

    await page.evaluate(id => openRedlineWorkbench(id), staged.id);
    await pause(2200);
    /* ---- WALKING PAST THE FIELDS QUESTION (17 Sep 2026) ----
       This contract is a DRAFT with its boxes still empty, which is exactly
       the case the owner's "Image 3 = A" asks about: the funnel offers to fill
       them before it goes. Nothing navigates while the question is up, so the
       reads below would find no held contract at all. This file is about what
       a SEND does to a contract's stage, so it takes the door a person takes
       — "Open Negotiate anyway" — and carries on. The question itself is
       measured in negotiations-door-verify 10. */
    {
      const skip = await page.$('#confirm-overlay #cf-cancel');
      if (skip) { await skip.click(); await pause(1200); }
    }
    /* RE-POINTED 14 Oct 2026 (the one-page Home plan, stage 5): the
       Negotiate page folded into Home — openRedlineWorkbench lands on Jambo's
       Redlines face (#pd-redface) beside Home's paper. The contract on it is
       pdRedFor() (the page's redlineHeldId() is null there), and the stage
       word the page's head said (#ws-status) is said on the paper's line
       (.ig-strip-ref: "ref · name · counterparty · stage"). Waited for, by
       THIS contract's id. */
    await page.waitForFunction(id => window.pdRedFor && pdRedFor() === id
      && !!document.querySelector('#pd-redface .rl-idx-top'), staged.id, { timeout: 8000 }).catch(() => {});
    const before = await page.evaluate(() => {
      /* RE-POINTED 17 Oct 2026 (round 6, "One line"): the stage is the line's own pill (.ig-line-st) beside the name, so the line is read whole */
      const e = document.getElementById('ig-strip');
      const c = getContract((window.pdRedFor && pdRedFor()) || redlineHeldId());
      return { word: e ? e.textContent.trim() : null, status: c ? c.status : null };
    });
    check('1b the head says Drafting, as the owner saw it',
      before.status === 'Draft' && /draft/i.test(before.word || ''), before);
    await page.screenshot({ path: path.join(OUT, '01-before.png') });

    /* THE REAL PRESS, not the model. The batch send is a proxy onto the page's
       one postbox, so this exercises the whole send.
       RE-POINTED 27 Aug 2026 (owner-asked: retire Publish Round from the page
       head). It is the column head's own Send all now — the same proxy onto the
       same postbox, and the only one left, which is why this looks for the
       proxy by its ATTRIBUTE rather than by a label: the journey under test is
       "a round that goes out moves the stage", and that must not be hostage to
       what the button is called. */
    /* RE-POINTED 14 Oct 2026 (stage 5): the column head is the face's */
    const pressed = await page.evaluate(() => {
      const b = document.querySelector('#pd-redface .rl-idx-top [data-redline-proxy="nego-send"]');
      if (!b) return false;
      b.click(); return true;
    });
    check('1c the batch send is in the column head and was pressed', pressed);
    /* SEND ALL SAYS WHAT TRAVELS (the owner's 9 Oct review, A7): a batch send
       to an address on file asks once, naming the changes. A person answers
       it; so does this check. */
    /* RE-POINTED 19 Oct 2026 (round 11 as drawn, "The letter": "Every way to
       send — Share on the paper's line, Send all on Redlines, Jambo's share —
       opens this same screen"; its third pass: Send all opens the letter
       without the review pop-up). The batch send no longer asks in a confirm
       box: it opens the one send screen, whose email names what travels
       ("proposes a change of its own: Clause 1 · …"), and the round goes on
       THAT screen's Send. The claim is kept — asked once, naming what
       travels, answered by a person. This draft still has empty boxes, so the
       letter's "Not ready" card asks for its tick first: the same door a
       person takes, as the fields question above is walked past. */
    {
      const up = await page.waitForFunction(() => {
        const s = document.getElementById('share-send');
        return !!document.querySelector('#modal-root .modal-in[data-sh-page] #sh-letter') && !!s && !s.disabled;
      }, null, { timeout: 12000 }).then(() => true).catch(() => false);
      const said = up ? await page.evaluate(() => (document.getElementById('sh-letter') || {}).innerText || '') : '';
      check('1c2 Send all opens the letter, naming what travels, and is answered',
        /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the new look's send screen names what travels in its
           "What goes" step; a first send of our own paper folds our fix into the baseline (OUR PAPER GOES OUT CLEAN THE FIRST
           TIME, negoFoldOwnFirstSend), so what travels is named as the round's clean copy and the fix kept in our history */
        up && ((/change/i.test(said) && /Clause 1\b/.test(said)) || (/round 1 · clean copy/.test(said) && /fix stays in your history/.test(said))), up ? said.slice(0, 400) : 'no letter');
      if (up) await page.evaluate(() => {
        const ack = document.getElementById('sh-ack'); if (ack && !ack.checked) ack.click();
        document.getElementById('share-send').click();
      });
    }
    await pause(4000);
    await page.screenshot({ path: path.join(OUT, '02-after.png') });

    /* RE-POINTED 14 Oct 2026 (stage 5): the face's contract, and the stage
       word on Home's paper line — asked for, bounded: the line is drawn again
       once the send has moved the stage */
    await page.waitForFunction(id => /review/i.test((document.getElementById('ig-strip') || {}).textContent || '')
      && getContract(id).status === 'Under Review', staged.id, { timeout: 6000 }).catch(() => {});
    const after = await page.evaluate(id => {
      const c = getContract(id);
      /* RE-POINTED 17 Oct 2026 (round 6, "One line"): the stage is the line's own pill (.ig-line-st) beside the name, so the line is read whole */
      const e = document.getElementById('ig-strip');
      return { status: c.status,
        word: e ? e.textContent.trim() : null,
        audit: (c.audit || []).map(a => `${a.action}: ${a.detail}`),
        source: c.source || null,
        triage: c.triage ? Object.keys(c.triage.steps || {}).sort() : null,
        round: (c.negotiation && c.negotiation.round) || null };
    }, staged.id);
    check('1d THE REPORTED FAULT: publishing a round leaves Drafting behind',
      after.status === 'Under Review', { status: after.status });
    check('1e and the head says so without a reload',
      /review/i.test(after.word || ''), { word: after.word });
    check('1f the record says what moved it',
      after.audit.some(l => /Status changed.*Under Review/.test(l)),
      after.audit.filter(l => /Status changed/.test(l)));
    check('1g and nothing claims it went back to Draft',
      !after.audit.some(l => /back to Draft/.test(l)),
      after.audit.filter(l => /Draft/.test(l)).slice(0, 3));

    /* ---- AND COPILOT READ IT, THOUGH NOBODY UPLOADED IT (Young, 17 Sep 2026) ----
       *"Make sure no matter which door ... copilot reads it."* Until today the
       readings had ONE caller, the upload, so this contract — seeded from a
       template, exactly like one made from the company standard library's Use
       button — went out to the counterparty having never been read.

       DRIVEN, not read off the source: the send above is the real press on the
       real postbox, and what is asked here is whether the reading STARTED on
       the far side of it. 1g2 is the CONTROL — with an upload in this chair the
       claim would be satisfied by the old behaviour and prove nothing. */
    check('1g2 the contract that just went out was never an upload (control)',
      after.source !== 'upload', { source: after.source });
    check('1g3 THE NEW RULE: leaving Draft starts the readings, whatever door made it',
      Array.isArray(after.triage) && after.triage.length > 0, { triage: after.triage });

    /* IT REACHES THE LIST TOO — the register is where this was most wrong. */
    await page.evaluate(() => (regPlaceSet({ show: 'list' }), setView('register')));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Contracts place opens on its Folders; the head's
       List pill is the way to the list */
    await page.waitForSelector('[data-ctf-show="list"]', { timeout: 10000 }).then(() => page.click('[data-ctf-show="list"]')).catch(() => {});
    await page.waitForSelector('#reg-tbody [data-row]', { timeout: 10000 }).catch(() => {});
    await pause(1800);
    /* RE-POINTED 24 Aug 2026 — the register's row states its stage as a dot and
       a word (.reg-stg) rather than a filled chip, so .badge finds nothing
       there now. The CLAIM is unchanged and is the one that matters: the LIST
       agrees the contract left Drafting. */
    const row = await page.evaluate(id => {
      const tr = document.querySelector(`#reg-tbody tr[data-row="${id}"]`);
      if (!tr) return { absent: true };
      /* RE-POINTED 28 Oct 2026 (THE LIST LANGUAGE): the stage word rides the grey line (.reg-stg-w) */
      /* RE-POINTED 16 Nov 2026 (#762): the new look's stage word stands in its Standing column (td.reg-standing) */
      const st = tr.querySelector('td.reg-standing') || tr.querySelector('.reg-stg-w') || tr.querySelector('.reg-stg') || tr.querySelector('.badge');
      return { chip: st ? st.textContent.trim() : '' };
    }, staged.id);
    check('1h and the contracts list agrees',
      !row.absent && /review/i.test(row.chip), row);

    /* ============================================================
       2 · OPENING A DIFFERENT NEGOTIATION MOVES NOBODY'S STAGE
       ============================================================ */
    const bench = await page.evaluate(async () => {
      /* Five live negotiations, all under review — the shape that made the
         reported fault: eighteen of them, demoted one press at a time. */
      const live = state.contracts
        .filter(x => x.status !== 'Signed' && x.status !== 'Declined');
      for (const c of live){
        await ensureFull(c); c.status = 'Under Review'; negoInit(c);
        const cl = negoClauseList(c);
        if (cl[0] && !(c.changes || []).length)
          await negoEditClause(c, cl[0].clauseId,
            cl[0].bodyHtml.replace(/\b(\d[\d,]*)\b/, m => String(+String(m).replace(/,/g, '') + 11)),
            { author: 'Amina Otieno', side: 'owner', why: 'Round one.' });
        persist(c);
      }
      await flushSaves();
      return live.map(c => c.id);
    });
    check('2a staged: a book of live negotiations, all under review',
      bench.length >= 5, { n: bench.length, ids: bench });

    for (const id of bench){
      await page.evaluate(i => openRedlineWorkbench(i), id);
      await pause(900);
    }
    await page.screenshot({ path: path.join(OUT, '03-after-walk.png') });

    const walked = await page.evaluate(ids => ids.map(i => {
      const c = getContract(i);
      return { id: i, status: c.status,
        demoted: (c.audit || []).some(a => /back to Draft/.test(a.detail || '')) };
    }), bench);
    check('2b WALKING THE WHOLE BOOK DEMOTES NOBODY',
      walked.every(x => x.status === 'Under Review'),
      walked.map(x => `${x.id}:${x.status}`));
    check('2c and writes nothing to anybody’s history about it',
      walked.every(x => !x.demoted), walked.filter(x => x.demoted));
    /* RE-POINTED 14 Oct 2026 (stage 5): the bench is the Redlines face now;
       pdRedFor() records which contract is on it */
    check('2d the bench still records which contract is on it',
      await page.evaluate(() => (window.pdRedFor && pdRedFor()) || redlineHeldId()) === bench[bench.length - 1]);

    /* THE ANNOUNCEMENT THAT NEVER WAS. The removed feature rested on a toast
       that was a BARE call and therefore drew nothing — the reason nobody could
       see this happening. Whatever else is on screen, that sentence is not. */
    const toasts = await page.evaluate(() =>
      [...document.querySelectorAll('#toast-root *')].map(e => e.textContent || '').join(' | '));
    check('2e nothing on screen says a contract was moved back',
      !/back to Draft/i.test(toasts), toasts.slice(0, 160));

    /* ============================================================
       3 · THE BOUNDS THAT MATTERED UNDER THE OLD RULE STILL HOLD
       ============================================================ */
    const sealed = await page.evaluate(async () => {
      const c = state.contracts.find(x => x.status === 'Signed');
      if (!c) return { none: true };
      await ensureFull(c); negoInit(c); persist(c); await flushSaves();
      return { id: c.id, before: c.status };
    });
    if (sealed.none) check('3a a signed contract exists to test with', false, sealed);
    else {
      await page.evaluate(id => openRedlineWorkbench(id), sealed.id);
      await pause(1400);
      await page.evaluate(id => openRedlineWorkbench(id), bench[0]);
      await pause(1400);
      const still = await page.evaluate(id => getContract(id).status, sealed.id);
      check('3a A SIGNED CONTRACT IS NEITHER DEMOTED NOR PROMOTED',
        still === 'Signed', { was: sealed.before, now: still });
    }

    check('no page errors anywhere in this run', errors.length === 0, errors.slice(0, 3));
  } catch (e) {
    check('the run completed', false, String(e && e.message || e));
  } finally {
    await browser.close();
    await h.stop();
  }

  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) { failed.forEach(f => console.log('  FAILED: ' + f.name)); process.exit(1); }
})();
