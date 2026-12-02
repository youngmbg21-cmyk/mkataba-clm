/* Chromium verification — THEIR EDIT PAGE, AND THE SAVE SYMBOL ON BOTH SEATS
   (Young, 28 Sep 2026: "the landing page should come with a button at the top
   that says edit"; "there should be no outline around the clause … If you
   attempt to click elsewhere you get pop up alerting you to save"; "okay we
   will go with symbol … build it both in the counterparty and owner page").
   ============================================================
   Measured off the parity fixture, both seats:

     1  their landing: Edit at the top, no pencil on the paper, the column's
        rows keep their buttons;
     2–5  (re-pointed 2 Dec 2026, fix 12) Edit opens the clause on the paper;
        Discard · Save come with typing; HaTi's underline = the Save's list;
        Ctrl+S files; another clause waits until this one is saved or discarded;
     6  OUR seat: the same symbol, Ctrl+S and tick;
     and, on both seats, Save and Discard are live while the caret is still in
     the words (3a2, 6a2), a misspelt defined term is caught (6e), and a
     misspelt word is underlined in red while typing (3a3, 6f, 6g), in the
     narrow window's clause panel too (7).

   Every driven half is GUARDED: a missing control reports FAIL rather than
   sitting out a long wait. Waits ask for the state, bounded. */
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { chromium } = require('playwright-core');

const OUT = process.env.SHOTS_DIR || path.join(__dirname, 'shots', 'their-edit-page');
const ROOT = path.join(__dirname, '..', '..');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain' };

function serve(){
  return new Promise(res => {
    const srv = http.createServer((req, rep) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
      const file = path.join(ROOT, rel || 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){
        rep.writeHead(404); rep.end('not found'); return;
      }
      rep.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(rep);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
/* A bounded wait that ASKS FOR THE STATE and answers whether it arrived. */
const until = async (page, fn, arg, ms = 5000) => {
  try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_){ return false; }
};
/* A press through the page's own DOM, so a missing control is a false, not a
   thirty-second retry loop. */
const press = (page, sel) => page.evaluate(s => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel);

const pause = ms => new Promise(r => setTimeout(r, ms));

/* A real click in a clause's words on the editor's paper, then End: the
   reader's own way into typing. */
const clickInto = async (page, re) => {
  const at = await page.evaluate(src => {
    const rx = new RegExp(src);
    const cl = [...document.querySelectorAll('#clause-editor #ce-doc [data-clause]')].find(e => rx.test(e.textContent));
    if (!cl) return null;
    const p = [...cl.querySelectorAll('p, div')].find(e => rx.test(e.textContent.trim()) && !e.querySelector('p')) || cl;
    const r = p.getBoundingClientRect();
    return { x: r.left + 40, y: r.top + 8 };
  }, re.source);
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  await until(page, () => !!document.querySelector('#clause-editor .ce-typing'), null, 3000);
  /* SLOW-RUNNER WAIT (26 Oct 2026): the click lands 40px in, mid-word ("Late
     p|ayments"); on GitHub's runner End sometimes arrived before the caret was
     in the box, so the typing split the word, the spell check held the Save,
     and 6f / 3d read red. Ask for the caret in the box, press End, and ask
     that it reached the end of its line. */
  await until(page, () => { const s = getSelection(), b = document.getElementById('ce-clausebody');
    return !!(b && s.rangeCount && b.contains(s.anchorNode)); }, null, 5000);
  for (let i = 0; i < 3; i++){
    await page.keyboard.press('End');
    const atEnd = await until(page, () => { const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return false;
      const r = s.getRangeAt(0).cloneRange(), n = s.anchorNode, blk = (n.nodeType === 1 ? n : n.parentElement).closest('p, div, li') || n.parentNode;
      r.setEnd(blk, blk.childNodes.length); return !r.toString().trim(); }, null, 1500);
    if (atEnd) break;
    console.log(`note: try ${i + 1}: End left the caret short of the line's end; pressing it again`);
  }
  return true;
};
/* The foot's two buttons, read while the caret is still in the box — no
   blur, no press: exactly what the reader sees mid-sentence. */
const footNow = page => page.evaluate(() => {
  const save = document.querySelector('#clause-editor [data-ce-act="save"]');
  const discard = document.querySelector('#clause-editor [data-ce-act="discard"]');
  const a = document.activeElement;
  return { focused: !!(a && a.closest && a.closest('#ce-clausebody')), save: save ? save.disabled : null,
    discard: discard ? discard.disabled : null, word: save ? save.textContent.trim() : '' };
});
/* HaTi's underline: the words its highlight covers, whether the browser's
   own underline is off on the box, and whether the rule paints a wavy line. */
const underlined = page => page.evaluate(() => {
  const h = CSS.highlights && CSS.highlights.get('hati-spell');
  const box = document.getElementById('ce-clausebody');
  let wavy = false;
  for (const sh of document.styleSheets){ let rs; try{ rs = sh.cssRules; }catch(_){ continue; }
    for (const r of rs) if (/::highlight\(hati-spell\)/.test(r.selectorText || '') && /wavy/.test(r.cssText)) wavy = true; }
  return { words: h ? [...h].map(r => r.toString()) : [], native: box ? box.spellcheck : null, wavy };
});
const symbol = page => page.evaluate(() => {
  const b = document.querySelector('#clause-editor #ce-doc .rl-cp-pill-save');
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return { vis: getComputedStyle(b).visibility, tip: b.getAttribute('data-tip'), word: b.textContent.trim(),
    label: b.getAttribute('aria-label'), svg: !!b.querySelector('svg'), x: r.left + r.width / 2, y: r.top + r.height / 2 };
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const PAGE = `http://127.0.0.1:${srv.address().port}/test/chromium/parity.html`;
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => check('no page error', false, e.message));
  await page.goto(PAGE, { waitUntil: 'load' });
  await page.evaluate(() => window.READY);

  /* ---- 6 · OUR SEAT FIRST (the fixture lands on it) ---- */
  const ourOpen = await page.evaluate(() => {
    const cl = negoClauseList(window.CONTRACT).find(x => /Late payments/.test(x.text || x.body || ''))
      || negoClauseList(window.CONTRACT)[1];
    return window.rlOpenClauseEditor ? rlOpenClauseEditor(window.CONTRACT, cl.clauseId, {}) !== false : false;
  });
  await until(page, () => !!document.getElementById('clause-editor'));
  const ourIn = ourOpen && await clickInto(page, /Late payments/);
  const ourRest = await symbol(page);
  check('6a our seat: the save symbol is placed on the clause, out of sight before typing',
    ourIn && !!ourRest && ourRest.vis === 'hidden', JSON.stringify(ourRest));
  await page.keyboard.type(' Paid promptly.');
  await until(page, () => document.getElementById('clause-editor').classList.contains('ce-typed'), null, 2000);
  const ourFoot = await footNow(page);
  check('6a2 our seat: while the caret is still in the words, Save is live, not grey (no foot Discard since 10 Oct)',
    /* RE-POINTED 11 Oct 2026: ONE PANEL FOR PLAYBOOK AND RISKS retired the
       foot's Discard (your own typing comes back with Ctrl+Z, or the question
       on the way out); the foot is ‹ k of n › and Save. Save is live. */
    ourFoot.focused && ourFoot.save === false && ourFoot.discard === null, JSON.stringify(ourFoot));
  const ourTyped = await symbol(page);
  check('6b …and shows once typed: a drawn disk, no word, named Save, the hover says the keys',
    !!ourTyped && ourTyped.vis === 'visible' && ourTyped.svg && ourTyped.word === '' && ourTyped.label === 'Save'
      && ourTyped.tip === 'Save · Ctrl+S', JSON.stringify(ourTyped));
  await page.keyboard.press('Control+s');
  const ourTick = await until(page, () => !!document.querySelector('#clause-editor .ce-saved-tick'), null, 3000);
  const ourAfter = await page.evaluate(() => ({ dirty: clauseEditorDirty(),
    typed: document.getElementById('clause-editor').classList.contains('ce-typed'),
    filed: /Paid promptly/.test(JSON.stringify(window.CONTRACT.changes || [])) }));
  check('6c Ctrl+S files it on our seat, and a tick shows where the symbol was',
    ourTick && !ourAfter.dirty && !ourAfter.typed && ourAfter.filed, JSON.stringify({ tick: ourTick, ...ourAfter }));
  const ourTickGone = await until(page, () => !document.querySelector('#clause-editor .ce-saved-tick'), null, 3000);
  check('6d the tick goes by itself', ourTickGone);
  /* A MISSPELT DEFINED TERM (Young, 28 Sep 2026: "fix the spelling error
     issue as it is not working"): the fixture's paper says "the Provider"; a
     capitalised slip of it used to pass as a name. */
  await clickInto(page, /Late payments/);
  await page.keyboard.type(' The Provdier pays and recieves.');
  const ul = await until(page, () => { const h = CSS.highlights && CSS.highlights.get('hati-spell'); return !!h && h.size >= 2; }, null, 5000);
  const ulOur = await underlined(page);
  await page.screenshot({ path: path.join(OUT, '06-underline-ours.png') });
  check('6f our seat: while typing, the misspelt words carry HaTi\'s red underline — the same words the Save will list, nothing else',
    ul && ulOur.words.join(',') === 'Provdier,recieves' && ulOur.native === false && ulOur.wavy, JSON.stringify(ulOur));
  await page.keyboard.press('Control+s');
  const spelt = await until(page, () => /Provdier/.test((document.getElementById('ce-spell') || {}).textContent || ''), null, 5000);
  const spell = await page.evaluate(() => ({ list: ((document.getElementById('ce-spell') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    dirty: clauseEditorDirty(), save: ((document.querySelector('#clause-editor [data-ce-act="save"]') || {}).textContent || '').trim() }));
  check('6e a capitalised slip of the contract\'s own term is caught, with the term as the suggestion, and nothing is filed',
    spelt && /Provider/.test(spell.list) && spell.dirty && /as written/i.test(spell.save), JSON.stringify(spell));
  await page.evaluate(() => rlCloseClauseEditor());
  const ulGone = await page.evaluate(() => !(CSS.highlights && CSS.highlights.has('hati-spell')));
  check('6g closing the page takes the underline with it', ulGone);

  /* ---- 1 · their landing ---- */
  await page.evaluate(() => window.SHOW_COUNTERPARTY());
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the real link's page marks itself with the outside
     look (html.lg-out) when the share's answer arrives (portalFetchShare → outsideLookApply); this harness draws the
     page without that fetch, so the mark is set here as the page sets it */
  await page.evaluate(() => { if (typeof window.outsideLookApply === 'function') window.outsideLookApply(); });
  await until(page, () => !!document.querySelector('#rl-changes-col .rl-card'));
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): their page draws the outside look, where Edit sits
     with every other head verb under More at the top (#pol-more opens #pol-pop); it is read with More open */
  if (await page.$('#pol-more')) { await page.click('#pol-more'); await pause(250); }
  const land = await page.evaluate(() => {
    const e = document.querySelector('#pt-edit');
    const r = e && e.getBoundingClientRect();
    /* (the outside look: Edit is a row of More's pop-up, which drops from the head at the page's top; painted there) */
    const pop = document.getElementById('pol-pop'), more = document.getElementById('pol-more');
    const hit = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    return { edit: !!e && r.width > 0 && (r.top < 80 || (!!pop && pop.contains(e) && !!more && more.getBoundingClientRect().top < 80 && !!hit && (hit === e || e.contains(hit)))), word: e ? e.textContent.trim() : '',
      pencils: document.querySelectorAll('#pt-nego #rl-doc .rl-cp-pill, #pt-nego #rl-doc [data-rl-cp-editor]').length,
      rows: document.querySelectorAll('#rl-changes-col .rl-card').length,
      verbs: [...document.querySelectorAll('#rl-changes-col .rl-card button')].map(b => b.textContent.trim()).filter(Boolean) };
  });
  await page.screenshot({ path: path.join(OUT, '01-landing.png') });
  if (await page.evaluate(() => { const p = document.getElementById('pol-pop'); return !!p && !p.hidden; })) { await page.click('#pol-more'); await pause(200); }
  check('1a Edit is at the top of their page', land.edit && land.word === 'Edit', JSON.stringify({ edit: land.edit, word: land.word }));
  check('1b their paper draws no pencil', land.pencils === 0, land.pencils);
  /* RE-POINTED (P-44, owner's pick 20 Nov 2026: the other side's page the Legora + Stripe way, "no Ladder and no Jambo
     advice on their side"): their rows keep Accept, Reject, Counter, Edit — and no longer offer the Ladder */
  check('1c their rows keep every button — Accept, Reject, Counter, Edit — and offer no Ladder',
    ['Accept', 'Reject', 'Counter', 'Edit'].every(v => land.verbs.includes(v)) && !land.verbs.includes('Ladder'), [...new Set(land.verbs)].join(','));

  /* ---- 2–5 · THEIR SEAT TYPES ON THE PAPER ----
     RE-POINTED 2 Dec 2026 (owner, fix 12: "land on the page and edit just like on a word document but in order to move
     on from each clause, you have to press save"; reverses 28 Sep's editing page on their side). Edit opens the clause
     in front of them ON THE PAPER; Save · Discard come with the first keystroke; HaTi's red underline and the Save's
     list are the same words; Ctrl+S files; another clause waits until this one is saved or discarded; the head never
     stands down, since no page opens over it. */
  const BOX = '#pt-nego .rl-paper .rl-inline-box[contenteditable="true"]';
  if (await page.$('#pol-more')) { await page.click('#pol-more'); await pause(200); }
  if (!(await press(page, '#pt-edit'))) check('2 the Edit button can be pressed', false, 'missing');
  const opened = await until(page, s => !!document.querySelector(s), BOX, 5000);
  const ed = await page.evaluate(s => ({ page: !!document.getElementById('clause-editor'),
    pop: !((document.getElementById('pol-pop') || { hidden: true }).hidden),
    acts: !!document.querySelector('#pt-nego .rl-inline-acts'),
    head: getComputedStyle(document.querySelector('.pw-id') || document.body).display,
    inPaper: !!(document.querySelector(s) && document.querySelector(s).closest('[data-nego-working]')) }), BOX);
  await page.screenshot({ path: path.join(OUT, '02-editing.png') });
  check('2a Edit opens a clause to type in, on the paper, and no editing page', opened && ed.inPaper && !ed.page, JSON.stringify(ed));
  check('2b More closes behind it, and nothing to save shows before typing', !ed.pop && !ed.acts, JSON.stringify(ed));
  check('2c their head stays', ed.head !== 'none', ed.head);
  /* the caret at the clause's end, then real keys */
  const focus = () => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.focus();
    const r = document.createRange(); r.selectNodeContents(b); r.collapse(false); const g = getSelection(); g.removeAllRanges(); g.addRange(r); return true; }, BOX);
  if (opened){
    await focus();
    await page.keyboard.type(' Paid promptly.');
    const acts = await until(page, () => !!document.querySelector('#pt-nego .rl-inline-acts [data-rl-inline="save"]'), null, 3000);
    const btns = await page.evaluate(() => [...document.querySelectorAll('#pt-nego .rl-inline-acts button')].map(b => b.textContent.trim()));
    check('3a the first keystroke brings Discard · Save beside the clause', acts && btns.includes('Discard') && btns.some(t => /^Save/.test(t)), btns.join(','));
    await pause(600);   /* an ABSENCE cannot be waited for: one underline beat (SPELL_UNDERLINE_MS) and a little */
    const clean = await page.evaluate(() => { const h = CSS.highlights && CSS.highlights.get('hati-spell'); return h ? h.size : 0; });
    check('3b correctly spelt words carry no underline', clean === 0, clean);
    await page.keyboard.type(' The Provdier recieves.');
    const ul = await until(page, () => { const h = CSS.highlights && CSS.highlights.get('hati-spell'); return !!h && h.size >= 2; }, null, 6000);
    const ulw = await page.evaluate(s => { const h = CSS.highlights && CSS.highlights.get('hati-spell'); const b = document.querySelector(s);
      return { words: h ? [...h].map(r => r.toString()) : [], native: b ? b.spellcheck : null }; }, BOX);
    check('3c misspelt words carry HaTi\'s red underline, not the browser\'s', ul && ulw.words.join(',') === 'Provdier,recieves' && ulw.native === false, JSON.stringify(ulw));
    await page.keyboard.press('Control+s');
    const listed = await until(page, () => /Provdier/.test((document.querySelector('#pt-nego .rl-inline-spell') || {}).textContent || ''), null, 8000);
    const sp = await page.evaluate(() => ({ list: ((document.querySelector('#pt-nego .rl-inline-spell') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
      save: ((document.querySelector('#pt-nego [data-rl-inline="save"]') || {}).textContent || '').trim() }));
    check('3d Ctrl+S lists the same words, the term as a suggestion, and files nothing yet', listed && /Provider/.test(sp.list) && /as written/i.test(sp.save), JSON.stringify(sp));
    await press(page, '#pt-nego [data-rl-inline="save"]');
    const filed = await until(page, s => !document.querySelector(s), BOX, 6000);
    const after = await page.evaluate(() => ({ filed: /Paid promptly/.test(JSON.stringify((window.CONTRACT && window.CONTRACT.changes) || []))
      || /Paid promptly/.test((document.getElementById('rl-changes-col') || {}).textContent || ''),
      ul: !!(CSS.highlights && CSS.highlights.has('hati-spell')) }));
    check('3e Save as written files it, the box closes, the underline goes', filed && after.filed && !after.ul, JSON.stringify({ filed, ...after }));

    /* ---- 4 · another clause waits until this one is saved or discarded ---- */
    const ids = await page.evaluate(() => [...document.querySelectorAll('#pt-nego .rl-paper [data-nego-working]')].map(x => x.getAttribute('data-nego-working')).filter(x => x !== 'front'));
    await page.evaluate(id => document.getElementById('pt-nego')._rlOpenEditor(id), ids[0]);
    const one = await until(page, s => !!document.querySelector(s), BOX, 4000);
    if (one){ await focus(); await page.keyboard.type(' Always.'); }
    /* the message is read where it is said (toast), not from the page's text: this harness draws no toast root */
    await page.evaluate(() => { window.__toasts = []; const t = window.toast; window.toast = function(m, k, o){ window.__toasts.push(String(m)); return t && t.apply(this, arguments); }; });
    await page.evaluate(id => document.getElementById('pt-nego')._rlOpenEditor(id), ids[ids.length - 1]);
    await until(page, () => (window.__toasts || []).some(m => /Save or discard/i.test(m)), null, 3000);
    const held = await page.evaluate(([a, b]) => ({ first: !!document.querySelector(`#pt-nego [data-nego-working="${a}"] .rl-inline-box`),
      second: !!document.querySelector(`#pt-nego [data-nego-working="${b}"] .rl-inline-box`),
      said: (window.__toasts || []).some(m => /Save or discard/i.test(m)) }), [ids[0], ids[ids.length - 1]]);
    await page.screenshot({ path: path.join(OUT, '05-save-first.png') });
    check('4a with words typed, another clause does not open, and it says why', one && held.first && !held.second && held.said, JSON.stringify(held));
    await press(page, '#pt-nego [data-rl-inline="discard"]');
    const gone = await until(page, s => !document.querySelector(s), BOX, 3000);
    const kept = await page.evaluate(() => /Always\./.test((document.querySelector('#pt-nego .rl-paper') || {}).textContent || ''));
    check('4b Discard drops the words and lets go', gone && !kept, JSON.stringify({ gone, kept }));
  }

  /* ---- 7 · the narrow window's clause panel underlines too ---- */
  await page.setViewportSize({ width: 900, height: 900 });
  await page.evaluate(() => window.SHOW_OWNER());
  await until(page, () => !!document.querySelector('#rl-doc [data-rl-cp-open]'));
  const opened7 = await page.evaluate(() => { const b = [...document.querySelectorAll('#rl-doc [data-rl-cp-open]')]
    .find(x => x.getAttribute('data-rl-cp-open') !== 'front'); if (!b) return false; b.click(); return true; });
  await until(page, () => !!document.querySelector('[data-rl-cp-edit]'), null, 3000);
  await press(page, '[data-rl-cp-edit]');
  const boxed7 = await until(page, () => !!document.querySelector('.nego-editing[contenteditable="true"]'), null, 3000);
  if (opened7 && boxed7){
    await page.evaluate(() => { const b = document.querySelector('.nego-editing[contenteditable="true"]');
      const r = document.createRange(); r.selectNodeContents(b); r.collapse(false);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); b.focus(); });
    await page.keyboard.type(' The Provdier recieves.');
  }
  await until(page, () => { const h = CSS.highlights && CSS.highlights.get('hati-spell'); return !!h && h.size >= 2; }, null, 5000);
  const ul7 = await page.evaluate(() => { const h = CSS.highlights && CSS.highlights.get('hati-spell');
    const b = document.querySelector('.nego-editing[contenteditable="true"]');
    return { words: h ? [...h].map(r => r.toString()) : [], native: b ? b.spellcheck : null }; });
  check('7 on a narrow window the clause panel\'s box underlines the same way', opened7 && boxed7
    && ul7.words.join(',') === 'Provdier,recieves' && ul7.native === false, JSON.stringify({ opened7, boxed7, ...ul7 }));

  /* 4c/4d run LAST since 26 Oct 2026: they type into a box of their own and take the
     focus with them, so standing before section 4 they could leave its first click
     with nowhere to land (GitHub, PR #485: focus on the page, "boxLog: []"). */
  /* ---- 4c/4d · WORDS TYPED AT A STRUCK RUN ARE NEVER LOST (26 Oct 2026) ----
     What GitHub's runner showed, once section 4 could name the culprit: the
     typed words had gone INTO a struck run (some Chromium builds take a point
     just after an inline element as the end of its text), and ceMarksClear —
     run by every repaint of the marks and by every read of the box for a save
     (ceBoxHtml) — removed the run and the words with it. This container's
     Chromium never puts them there and this fixture draws no struck run at
     that moment, so the two checks build a box of their own with one, wired
     the way the editor's is (ceAtomWall on beforeinput), and drive it with
     real keys. 4c: words typed at the run's end land beside it. 4d: words that
     DID land inside it (as that Chromium does) are read for the save, put back
     beside it by the clear, and the caret's count lands after them.
     Red at the parent: 4d (the read and the clear dropped the words). */
  const runBox = async extra => page.evaluate(x => {
    document.getElementById('t-runbox')?.remove();
    const b = document.createElement('div'); b.id = 't-runbox'; b.contentEditable = 'true';
    b.style.cssText = 'position:fixed;left:20px;bottom:20px;width:520px;z-index:99999;background:#fff;font:15px serif;padding:8px';
    b.innerHTML = '<p>Late payments are charged<del class="hati-del nego-del rl-them" data-ce-mark="del" data-ce-was=" at two per cent"> at two per cent' + (x || '') + '</del></p>';
    document.body.appendChild(b);
    b.addEventListener('beforeinput', ev => window.ceAtomWall(b, ev));
    b.focus();
    const t = b.querySelector('del').firstChild;
    const r = document.createRange(); r.setStart(t, t.data.length); r.collapse(true);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    return true;
  }, extra);
  await runBox('');
  await page.keyboard.type(' Kept.');
  const typedAt = await page.evaluate(() => { const b = document.getElementById('t-runbox');
    const run = b.querySelector('[data-ce-mark="del"]');
    const read = window.ceBoxHtml(b);
    return { run: run ? run.textContent : null, read: /Kept\./.test(read), shown: /Kept\./.test(b.textContent) }; });
  check('4c words typed at the end of a struck run land beside it, not in it, and the save reads them',
    typedAt.run === ' at two per cent' && typedAt.read && typedAt.shown, JSON.stringify(typedAt));
  await runBox(' Forced.');
  const inside = await page.evaluate(() => { const b = document.getElementById('t-runbox');
    const read = /Forced\./.test(window.ceBoxHtml(b));
    const kept = window.ceMarksClear(b);
    const txt = b.textContent;
    return { read, shown: /Forced\./.test(txt), noRun: !b.querySelector('[data-ce-mark="del"]'),
      caretAfter: !!kept && kept.after === txt.indexOf(' Forced.') + ' Forced.'.length };
  });
  check('4d words that landed inside a struck run are read for the save, kept by the clear, and the caret count lands after them',
    inside.read && inside.shown && inside.noRun && inside.caretAfter, JSON.stringify(inside));
  await page.evaluate(() => document.getElementById('t-runbox')?.remove());

  await browser.close(); srv.close();
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - failed} of ${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
