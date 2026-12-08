/* Chromium verification: THE TIDY SWEEP — nothing spills, nothing squeezes,
   nothing overlaps (owner, 22 Oct 2026, over two screenshots).
   =====================================================================
   "how do i ensure I have instructions for claude cleans up all these
   attention to detail issues like the one highlighted in the image? I have
   also seen numbers get out of their cards in the board." Then, over the
   Board's side list: "This is very very poor showing me a cut off card and
   you have to scroll to have visibility ... This should be part of the whole
   platform sweep."

   The first picture: the New agreement sheet's "the closest" tag folded onto
   two lines and sat on the template's name. The second: the Board's contract
   card in a side list wider than its room (a sideways scrollbar, "Clause 20 ·
   LIMITAT" cut mid-word), "4 open · 0 settled · 0 rounds" broken over three
   lines, boxes cut at the bottom edge.

   WHAT THIS MEASURES, on the painted page, at the owner's three screens
   (1440×780, 1536×730, 1366×950), on every page a person can open:
     SPILL     a thing painted past the edge of the card it sits in
     CUT       words clipped mid-word (overflow hidden, no ellipsis) or the
               page/a panel scrolling sideways
     SQUEEZE   a one-line thing (button, tag, chip, count, figure) on two lines
     OVERLAP   two pieces of text painted on top of each other
   A pane that scrolls DOWN is not a fault (a long list is allowed to run on);
   sideways is. Shortening with "…" is a choice, not a cut, and is only counted.

   MEASURED AT THE PARENT (e05849a, before the fixes): "the closest" on two
   lines at 1440 and on the iPad (13px past its card there); the Board's side
   list card 615px wider than its 560px panel, its action row 633px and a
   clause link 246px past their boxes; Jambo's house 3px wider than the page.
   One alarm was the check's own: the Dossier's rows below the feed's bottom
   are carried by a scroller and never painted (now `clipped`).

   AFTER MOTION (Round 1, 9 Nov 2026): every place is measured again after
   its biggest own scroller moves and after its first unchosen tab is pressed
   (SCROLL_ONE, TAB_SWITCH below). The Calendar's Month, Week and Horizon tabs
   and Contracts' Wall are places of their own; the new look's pages carry
   their own waiting marks.

   Run: node test/chromium/tidy-sweep-verify.js
        HATI_TIDY_ONLY=board,draft node test/chromium/tidy-sweep-verify.js
   The new look's frame:  HATI_TIDY_NEW_LOOK=1 node test/chromium/tidy-sweep-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, pageFn } = require('../helpers');

const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'tidy-sweep');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

/* THE OWNER'S THREE SCREENS (CLAUDE.md, STANDING LESSONS). */
const SCREENS = [
  { k: 'laptop-a', w: 1440, h: 780 },
  { k: 'laptop-b', w: 1536, h: 730 },
  { k: 'ipad', w: 1366, h: 950 },
];

let pass = 0, fail = 0;
const check = (name, ok, detail) => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
const blocked = [];
const drive = async (page, fn, arg, fallback) => {
  try { return arg === undefined ? await page.evaluate(fn) : await page.evaluate(fn, arg); }
  catch (e) { blocked.push(String((e && e.message) || e).split('\n')[0]); return fallback; }
};
const waitFor = async (page, fn, arg, ms = 10000) => {
  try { await page.waitForFunction(pageFn(fn), arg, { timeout: ms }); return true; } catch (_) { return false; }
};
const settle = async page => { await page.evaluate(() => document.fonts.ready).catch(() => {}); await page.waitForTimeout(700); };

/* ============================================================
   AFTER MOTION (Round 1, 9 Nov 2026). The owner's Calendar ghost — the top of
   the Horizon list painted twice, a small scrollbar on its first row — was
   clean at first paint in every sweep; it appears after something moves. So
   each place is measured a second and third time: after its biggest own
   scroller is moved down (the panel's scroller is not the page's), and after
   its first unchosen tab is pressed (a page tab before a panel tab). A place
   with no scroller or no tab simply reports none.
   ============================================================ */
const SCROLL_ONE = `(() => {
  const panel = document.querySelector('#ig-dock, #ins-panel, #st-side, #tb-rail, #cal-plan');
  const list = [...document.querySelectorAll('*')].filter(el => { const c = getComputedStyle(el); if (!/(auto|scroll)/.test(c.overflowY)) return false;
    const r = el.getBoundingClientRect(); return r.height > 200 && r.width > 300 && el.scrollHeight > el.clientHeight + 40 && !(panel && panel.contains(el)) && !el.closest('#modal-root'); });
  const sc = list.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0]; if (!sc) return null;
  sc.scrollTop = Math.round(sc.clientHeight * 0.6);
  return sc.id ? '#' + sc.id : (String(sc.className).split(/\\s+/)[0] ? '.' + String(sc.className).split(/\\s+/)[0] : sc.tagName.toLowerCase());
})()`;
const TAB_SWITCH = `(() => {
  const panel = document.querySelector('#ig-dock, #ins-panel, #st-side, #tb-rail, #cal-plan');
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; };
  const sel = '[role="tab"][aria-selected="false"], [data-cal-view]:not(.on):not([aria-pressed="true"]), [data-lh-view]:not(.on):not([aria-pressed="true"]), [data-lh-tab]:not(.on):not([aria-pressed="true"]), .ph-tabs a:not(.on), [data-reg-home] [data-ct-show][aria-pressed="false"], [data-pd-tab]:not(.on):not([aria-selected="true"])';
  const all = [...document.querySelectorAll(sel)].filter(vis).filter(el => !el.closest('#modal-root') && !el.disabled);
  const onPage = all.filter(el => !(panel && panel.contains(el)));
  const el = onPage[0] || all[0]; if (!el) return null;
  const txt = e => ((e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 30)) || e.getAttribute('aria-label') || '';
  /* the tab that was chosen, to press again afterwards: a page remembers its tab (placeSave), and the next screen must open where this one did */
  const was = el.parentElement ? [...el.parentElement.children].find(s => s !== el && (s.classList.contains('on') || s.getAttribute('aria-selected') === 'true' || s.getAttribute('aria-pressed') === 'true')) : null;
  el.click(); return { word: txt(el) || 'a tab', back: was ? txt(was) : '' };
})()`;
const TAB_RESTORE = `(back => {
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const sel = '[role="tab"], [data-cal-view], [data-lh-view], [data-lh-tab], .ph-tabs a, [data-reg-home] [data-ct-show], [data-ctf-show], [data-pd-tab]';
  const txt = e => ((e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 30)) || e.getAttribute('aria-label') || '';
  const el = [...document.querySelectorAll(sel)].filter(vis).find(e => txt(e) === back); if (el) el.click(); return !!el;
})`;

/* ============================================================
   THE MEASURE, run inside the page. One reading of everything painted in the
   window: what spills, what is cut, what is squeezed, what overlaps.
   ============================================================ */
const MEASURE = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const R = el => el.getBoundingClientRect();
  const vis = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = R(el); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw; };
  const words = el => (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
  const who = el => { const id = el.id ? '#' + el.id : ''; const cls = (typeof el.className === 'string' ? el.className : '').split(/\\s+/).filter(Boolean).slice(0, 2).map(c => '.' + c).join('');
    return el.tagName.toLowerCase() + id + cls; };
  const inside = el => { let p = el.parentElement, out = []; while (p && p !== document.body && out.length < 3) { out.push(who(p)); p = p.parentElement; } return out.join(' < '); };
  /* an ancestor hides its children only by display, visibility or opacity — a zero-height holder of fixed things (#modal-root) shows them still */
  const gone = el => { const cs = getComputedStyle(el); return cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0; };
  const hidden = el => { if (!vis(el)) return true; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (gone(p)) return true; } return false; };
  /* COVERED: a thing under a page, a sheet or a dialog is not what the reader sees — the painted pixel at its middle decides */
  const covered = el => { const r = R(el); const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + Math.min(r.height / 2, 8)));
    const top = document.elementFromPoint(x, y); if (!top) return true; return !(top === el || el.contains(top) || top.contains(el)); };
  const every = [...document.body.querySelectorAll('*')].filter(el => !el.closest('script,style,svg,canvas,template,noscript,.sr-only,[aria-hidden="true"]'));
  const shown = every.filter(el => !hidden(el));
  const all = shown.filter(el => !covered(el));
  const whyHidden = el => { for (let p = el; p && p !== document.body; p = p.parentElement) { if (!vis(p)) { const cs = getComputedStyle(p), r = R(p); return who(p) + ' display=' + cs.display + ' vis=' + cs.visibility + ' op=' + cs.opacity + ' rect=' + [r.left, r.top, r.width, r.height].map(Math.round).join(','); } } return 'shown'; };
  const feed = document.getElementById('igd-feed');
  const tally = { vw, vh, every: every.length, shown: shown.length, seen: all.length, feed: feed ? [feed.getBoundingClientRect().top, feed.getBoundingClientRect().bottom, getComputedStyle(feed).overflowY, feed.scrollTop].map(x => typeof x === 'number' ? Math.round(x) : x).join(',') : 'none',
    best: (() => { const t = document.querySelector('.na-best'); if (!t) return 'none'; const c = t.closest('.na-pick'), n = c && c.querySelector('.na-pick-n'); const rr = r => [r.left, r.right, r.width].map(Math.round).join(','); return 'tag ' + rr(t.getBoundingClientRect()) + ' name ' + rr(n.getBoundingClientRect()) + ' card ' + rr(c.getBoundingClientRect()) + ' cols ' + getComputedStyle(c).gridTemplateColumns; })(), naBest: document.querySelector('.na-best') ? whyHidden(document.querySelector('.na-best')) : 'none', sampleCovered: shown.filter(el => covered(el)).slice(0, 6).map(el => { const r = R(el); const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + Math.min(r.height / 2, 8)))); return who(el) + ' under ' + (top ? who(top) : 'nothing'); }) };
  const out = { spill: [], cut: [], squeeze: [], overlap: [], scrollX: [], ellipsis: 0, counted: all.length, tally };
  const line = el => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;

  /* SIDEWAYS SCROLL: the page, or any box, wider than its room. */
  if (document.documentElement.scrollWidth > vw + 1) out.scrollX.push({ who: 'the page', by: document.documentElement.scrollWidth - vw });
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && /(auto|scroll)/.test(cs.overflowX) && el.clientHeight > 40)
      out.scrollX.push({ who: who(el), in: inside(el), by: el.scrollWidth - el.clientWidth });
  }

  /* CUT: a text-bearing box clipping its own words with no ellipsis. */
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!/(hidden|clip)/.test(cs.overflowX)) continue;
    if (el.scrollWidth <= el.clientWidth + 2 || el.clientWidth <= 0) continue;
    const w = words(el); if (!w || w.length > 160) continue;
    if (cs.textOverflow === 'ellipsis' && cs.whiteSpace === 'nowrap') { out.ellipsis++; continue; }
    /* a box whose child is itself a scroller or an ellipsised line is that child's story */
    if ([...el.children].some(ch => { const c = getComputedStyle(ch); return /(auto|scroll)/.test(c.overflowX) || (c.textOverflow === 'ellipsis' && c.whiteSpace === 'nowrap'); })) continue;
    out.cut.push({ who: who(el), in: inside(el), text: w.slice(0, 60), by: el.scrollWidth - el.clientWidth });
  }

  /* SQUEEZE: a thing meant for one line painted on two. */
  const ONE = 'button, .hb-chip, .jb-chip, .na-best, .reg-chip, .lh-chip, .ui-chip, .chip, .tag, .pill, .badge, .hb-fig-n, .igx-fig-n, .lh-tab, .ph-tab, .reg-stg, [class*="-count"], [class*="-tag"], [class*="-badge"], [class*="-pill"], .ui-btn, .hb-btn, .hb-link, .ui-link, th';
  for (const el of all) {
    if (!el.matches(ONE)) continue;
    const cs = getComputedStyle(el);
    if (cs.whiteSpace === 'normal' && cs.display === 'block') continue; /* a paragraph-like link: wraps by rule */
    /* two lines BY DESIGN: a figure's word over its number (Your book's row, the card's tile), a tab's count over its word, a sentence with its act in it */
    /* …and the Dossier's stage line (Round 4, owner's "mix", 24 Oct 2026): a stage's name over its date or "N to do" */
    /* …and the Dossier's door rows (owner picked "Two lines", 25 Oct 2026; CLAUDE.md: a long name takes two lines, then "…"):
       with the last column's one grey pill (29 Oct 2026) a value like "Warehousing & Distribution" reads whole on two lines */
    /* …and a folder tile (the new look's Contracts › Folders, 9 Nov 2026): a button-card of four lines, name · count · bar · money */
    /* …and a folder row (the folders, the Legora way, owner's pick 9 Nov 2026, f983): the name over its grey line */
    /* …and, RE-POINTED 17 Nov 2026 (the new look is the only look, #762), Jambo's five parts (owner, 15 Nov 2026, "Build as
       drawn"; js/components.js jamboOverviewFiveHtml): a tile's number over its word (.jov5-g: <b> over <span>, a column),
       a row's name over its grey line (.jov5-row: .jov5-rt a column; a long name two lines, then "…"), and Contracts'
       view tiles (.ctf-view: the number · the view's name · its grey line, each held to one line with "…") */
    /* …and, RE-POINTED 17 Nov 2026 (#762, Our paper: shelves, then the Legora way), Our paper's four figures on Shelves
       (.tpln5-fig: the number over its word, a column, the word held to one line with "…" — the same tile as .jov5-g) */
    /* …and, RE-POINTED (P-13, owner's pick 20 Nov 2026: Obligations the Stripe way), its figure tiles (.obs-tile: the word and
       its note over the number and its tiny chart, a column, like .jov5-g) */
    /* …and, RE-POINTED (P-31, owner's pick 20 Nov 2026: Contracts the Legora + Stripe way), the folders landing's four
       figure cards (button.ctf-fig: the word over the number over its grey note, a column, the note held to one line with "…") */
    if (el.matches('.obs-tile, .ctf-fig, .ui-link-say, .hb-say, .hb-mi, [data-dlg-cancel], .hb-fig-main, .hb-fig, .hb-cfig, .pd-tab, .hb-payk-i, .igx-fig, .na-pick, .hb-card, .tpl-pf-i, .ds-ln-st, .pd-dossier button.pd-ck-hd, .ctf-card, .ctf-row, .jov5-g, .jov5-row, .ctf-view, .tpln5-fig')) continue;
    const w = words(el); if (!w || w.length > 48) continue;
    if (el.querySelector('br, p, div, ul, table')) continue;
    /* THE LINES THE WORDS TOOK, not the box's height: a tag with a fixed height folds its words inside it and the box never grows */
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rects = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) { if (!n.textContent.trim()) continue; const pe = n.parentElement; if (!pe || hidden(pe)) continue;
      let abs = false; for (let q = pe; q && q !== el; q = q.parentElement) { const qc = getComputedStyle(q); if (qc.position === 'absolute' || qc.position === 'fixed') { abs = true; break; } } if (abs) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); rects.push(...rg.getClientRects()); }
    const lh = line(el), tops = rects.filter(q => q.width > 2 && q.height > 2).map(q => q.top).sort((a, b) => a - b);
    let lines = tops.length ? 1 : 0; for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] > lh * 0.6) lines++;
    if (lines > 1) out.squeeze.push({ who: who(el), in: inside(el), text: w.slice(0, 48), lines, h: Math.round(R(el).height) });
  }

  /* SPILL: anything painted past the card it sits in, where that card does not scroll. */
  const CARD = '.hb-card, .hb-fig, .hb-sheet, .igx-card, .igx-fig, .ph-card, .ca-card, .jb-card, .na-pick, .na-sec, .sap-page > section, .rl-card, .hb-csec, .hb-cfig, .ins-panel, #ins-panel, .dlg, .ui-dialog, .room-band, .ct-card, .lh-head, .hb-chead, .hb-ag, .hb-ins, .jl-frame, .dk-notice, .ob-card, .st-card, .cu-card, .dir-card, .mig-side, .tpl-card, .hb-sheet-b';
  for (const card of all) {
    if (!card.matches(CARD)) continue;
    const ccs = getComputedStyle(card); if (/(auto|scroll|hidden|clip)/.test(ccs.overflow) || /(auto|scroll|hidden|clip)/.test(ccs.overflowX)) continue;
    const cr = R(card);
    for (const el of card.querySelectorAll('*')) {
      if (hidden(el) || el.closest('svg,canvas')) continue;
      const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.position === 'absolute') continue;
      /* a scroller between the two keeps its own children */
      let p = el.parentElement, kept = false; while (p && p !== card) { const pc = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(pc.overflow) || /(auto|scroll|hidden|clip)/.test(pc.overflowX)) { kept = true; break; } p = p.parentElement; }
      if (kept) continue;
      const r = R(el); if (!r.width || !r.height) continue;
      const over = Math.max(r.right - cr.right, r.bottom - cr.bottom, cr.left - r.left);
      if (over > 2 && words(el)) out.spill.push({ who: who(el), in: who(card), text: words(el).slice(0, 48), by: Math.round(over) });
    }
  }
  /* one line per card, the worst spill */
  const best = {}; for (const s of out.spill) { if (!best[s.in] || best[s.in].by < s.by) best[s.in] = s; } out.spill = Object.values(best);

  /* OVERLAP: two text leaves painted on each other (neither inside the other). */
  /* NOT PAINTED: a thing carried past the box of a scroller it sits in (the Dossier's rows below the feed's bottom) — its rect still intersects, its pixels do not */
  const clipped = el => { const r = R(el); for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (!/(auto|scroll|hidden|clip)/.test(cs.overflowY + cs.overflowX)) continue; const b = p.getBoundingClientRect(); if (r.bottom <= b.top + 1 || r.top >= b.bottom - 1 || r.right <= b.left + 1 || r.left >= b.right - 1) return true; } return false; };
  /* WHAT IS PAINTED OF IT: the rect cut down to every scroller it sits in — the last row of a feed, half under its foot, overlaps nothing with the half that shows */
  const visRect = el => { let r = R(el), l = r.left, t = r.top, rt = r.right, bt = r.bottom; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (!/(auto|scroll|hidden|clip)/.test(cs.overflowY + cs.overflowX)) continue; const b = p.getBoundingClientRect(); l = Math.max(l, b.left); t = Math.max(t, b.top); rt = Math.min(rt, b.right); bt = Math.min(bt, b.bottom); } return { left: l, top: t, right: rt, bottom: bt, width: rt - l, height: bt - t }; };
  const leaves = all.filter(el => !clipped(el)).filter(el => { if (!el.childNodes.length) return false; let t = false; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) t = true; return t; })
    .map(el => ({ el, r: visRect(el), w: words(el) })).filter(x => x.w && x.r.width > 4 && x.r.height > 4);
  const seen = new Set();
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const a = leaves[i], b = leaves[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ox < 4 || oy < 6) continue;
    /* A WRAPPED INLINE IS ITS LINES, NOT THEIR UNION (9 Nov 2026, Round 0's "Our paper's preview paints a blank over a
       name"): "Highland Corporate Ltd" ending one line and starting the next has a box from the first line's end to the
       second line's start, and the "Counterparty" blank on the second line sat inside that box, not under any word. Two
       pieces overlap only where a line of one meets a line of the other. */
    const lineRects = el => [...el.getClientRects()].filter(q => q.width > 2 && q.height > 2);
    const la = lineRects(a.el), lb = lineRects(b.el);
    if ((la.length > 1 || lb.length > 1) && !la.some(p => lb.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) >= 4 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) >= 6))) continue;
    /* one on top of the other by design (a pop-up, a panel, a dialog, a tip, a fixed bar): different stacking roots */
    const stackOf = el => { let p = el; while (p && p !== document.body) { const cs = getComputedStyle(p); if (cs.position === 'fixed' || (cs.position !== 'static' && cs.zIndex !== 'auto')) return p; p = p.parentElement; } return document.body; };
    if (stackOf(a.el) !== stackOf(b.el)) continue;
    /* the painted pixel decides: the point in the overlap belongs to one of them */
    const px = Math.max(a.r.left, b.r.left) + ox / 2, py = Math.max(a.r.top, b.r.top) + oy / 2;
    const top = document.elementFromPoint(px, py); if (!top) continue;
    const hit = x => top === x.el || x.el.contains(top) || top.contains(x.el);
    if (!(hit(a) && hit(b)) && !(hit(a) || hit(b))) continue;
    const key = a.w.slice(0, 20) + '|' + b.w.slice(0, 20); if (seen.has(key)) continue; seen.add(key);
    const rr = r => [r.left, r.top, r.right, r.bottom].map(Math.round).join(',');
    out.overlap.push({ a: a.w.slice(0, 40), b: b.w.slice(0, 40), who: who(a.el) + ' × ' + who(b.el), in: inside(a.el), ox: Math.round(ox), oy: Math.round(oy), ar: rr(a.r), br: rr(b.r), top: who(top) });
  }
  /* ROOM INSIDE A CARD (owner, 25 Oct 2026: "ensure the words are not close to the edges of the cards. there
     should be a minimum distance and the top and the bottom should have the same distance to the edge so should
     the left and right edges"; "go with 16px, apply it everywhere"): a card is a painted box — its own ground,
     lift or edge, corners of 8px or more — 120 wide and 36 tall at least, holding words. The first and last
     line (or control) stand CARD_ROOM from the top and the bottom, the words CARD_ROOM from the left and the
     widest block that carries them CARD_ROOM from the right, each within CARD_ROOM_SLACK. A pill, chip, tag or
     button is a control, not a card; a scroller's edge is its view; the paper is the document's own. */
  const CARD_ROOM = 16, CARD_ROOM_SLACK = 3;
  const paintOf = el => { const cs = getComputedStyle(el); const bg = cs.backgroundColor;
    return (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') || cs.boxShadow !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderLeftWidth) > 0); };
  const groundOf = el => { for (let p = el.parentElement; p; p = p.parentElement) { const bg = getComputedStyle(p).backgroundColor; if (bg && bg !== 'rgba(0, 0, 0, 0)') return bg; } return 'rgb(255, 255, 255)'; };
  const CTRL = 'button, a, input, select, textarea, label, svg, img, canvas, table, thead, tbody, tr, td, th, ul, ol, li, nav, [contenteditable], .cal-day, .cal-wk-slot, .cal-lad, .pill, .chip, [class*="-chip"], [class*="-pill"], [class*="-tag"], [class*="-badge"], [role="tab"], [role="tablist"], [role="menuitem"], [role="option"], [role="menu"]';
  const isCard = el => { if (el.matches(CTRL)) return false; const c = getComputedStyle(el); if (parseFloat(c.borderTopLeftRadius) < 8 || !paintOf(el)) return false; const e = c.boxShadow !== 'none' || parseFloat(c.borderTopWidth) > 0; return e || c.backgroundColor !== groundOf(el); };
  const cardsIn = el => [...el.querySelectorAll('*')].some(d => d.getBoundingClientRect().width >= 120 && d.getBoundingClientRect().height >= 36 && !hidden(d) && isCard(d));
  out.room = [];
  for (const el of all) {
    if (el.matches(CTRL)) continue;
    if (el.closest('svg, canvas, .tb-paper, .hati-doc, .doc-surface, .doc-sheet, [contenteditable="true"], .hb-dark, [data-toast], .toast')) continue;
    /* RE-POINTED 17 Nov 2026 (the new look is the only look, #762; owner's ruling, round 3 "KEEP AS DRAWN"): Jambo's soft
       groups (.jov5-group, js/components.js jamboOverviewFiveHtml) are a LIST of rows with 8–12px inside, not a card — the
       16px rule is not asked of the group; what is still asked of it is that nothing runs PAST its edges (the ruling: "the
       8px overflow past a group's foot is still a fault") */
    const listGroup = el.matches('.jov5-group');
    const cs = getComputedStyle(el);
    if (parseFloat(cs.borderTopLeftRadius) < 8 || !paintOf(el)) continue;
    const edged = cs.boxShadow !== 'none' || parseFloat(cs.borderTopWidth) > 0;
    if (!edged && cs.backgroundColor === groundOf(el)) continue;   /* the same ground as around it, no edge: no box the eye sees */
    if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX)) continue;
    const r = R(el); if (r.width < 120 || r.height < 36 || r.top < 0 || r.bottom > vh || r.height > vh * 0.6) continue;   /* a half of the page or a whole panel is a frame, not a card */
    if (cardsIn(el)) continue;   /* a card that holds cards is a frame: the cards inside it are measured */
    /* a card that is ONLY a head line (Today's insights: its pictures are their own cards) is a head, not a body —
       the same band as the Needs you card's head, which the sweep leaves out as a frame's; it stands at the
       Board's head padding (owner, 26 Oct 2026: "the same height as the Needs you") and is not measured for 16px */
    { const kids = [...el.children].filter(k => !hidden(k)); if (kids.length === 1 && kids[0].matches('header.hb-ch')) continue; }
    if (el.querySelector('table, [role="row"], [role="grid"], [role="list"], .hati-doc, .tpl-pf-sheet, .doc-sheet')) continue;
    /* a stack of rows (three or more children of one kind, edge to edge) is a list's frame too */
    { const kids = [...el.children].filter(k => !hidden(k)); const tally = {}; kids.forEach(k => { const key = k.tagName + '.' + String(k.className).split(' ')[0]; tally[key] = (tally[key] || 0) + (Math.abs(R(k).width - r.width) < 4 ? 1 : 0); });
      if (Object.values(tally).some(n => n >= 3) || (kids.length >= 2 && kids.every(k => Math.abs(R(k).width - r.width) < 4 && (k.matches('button, a') || k.classList[0] === kids[0].classList[0]))) || (kids.length >= 1 && kids.every(k => Math.abs(R(k).width - r.width) < 4 && k.matches('button, a') && paintOf(k)))) continue; }   /* a list's frame (rows run edge to edge by design), or the paper's */   /* a list's frame: its rows run edge to edge by design */
    let t = Infinity, b = -Infinity, l = Infinity, rt = -Infinity, txt = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue; const pe = n.parentElement; if (!pe || hidden(pe)) continue;
      let off = false; for (let q = pe; q && q !== el; q = q.parentElement) { const qc = getComputedStyle(q); if (qc.position === 'absolute' || qc.position === 'fixed' || /(auto|scroll)/.test(qc.overflowY)) { off = true; break; } } if (off) continue;
      /* words inside a control: the control's own edge is what stands near the card's */
      /* RE-POINTED 21 Nov 2026 (P-33): a label dressed as a button (.ui-btn on a span, Import's "Choose files") paints its own box */
      const ctl0 = pe.closest('button, a, .ui-btn, .pill, [class*="-pill"], [class*="-chip"], [class*="-tag"]');
      /* only a control that paints its own box; a word-link's edge is its words */
      const ctl = ctl0 && el.contains(ctl0) && ctl0 !== el && paintOf(ctl0) ? ctl0 : null;
      /* words cut with "…" paint only inside their box: their range runs on past it */
      const clipTo = (() => { for (let q = pe; q && q !== el; q = q.parentElement) { if (/(hidden|clip)/.test(getComputedStyle(q).overflowX)) return R(q); } return null; })();
      /* RE-POINTED 17 Nov 2026 (#762): words held to two lines ("…", -webkit-line-clamp) paint only inside their box downward
         too — the hidden lines' range is not what the eye sees */
      const clipY = (() => { for (let q = pe; q && q !== el; q = q.parentElement) { const qc = getComputedStyle(q); if (/(hidden|clip)/.test(qc.overflowY) && qc.webkitLineClamp && qc.webkitLineClamp !== 'none') return R(q); } return null; })();
      const clip0 = q => clipTo ? { top: q.top, bottom: q.bottom, left: Math.max(q.left, clipTo.left), right: Math.min(q.right, clipTo.right), width: Math.min(q.right, clipTo.right) - Math.max(q.left, clipTo.left), height: q.height } : q;
      const clip = q => { const a = clip0(q); if (!clipY) return a; const top = Math.max(a.top, clipY.top), bottom = Math.min(a.bottom, clipY.bottom); return { top, bottom, left: a.left, right: a.right, width: a.width, height: bottom - top }; };
      const rects = ctl && el.contains(ctl) && ctl !== el ? [R(ctl)] : (() => { const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()].map(clip); })();
      for (const q of rects) { if (q.width < 1 || q.height < 1) continue; t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); rt = Math.max(rt, q.right); }
      /* a wrapped line ends where its block ends: the nearest block's content edge stands for the right */
      if (!ctl) { let q = pe; for (; q && q !== el; q = q.parentElement) { const qc = getComputedStyle(q); if (/^(block|flex|grid|list-item|flow-root)$/.test(qc.display)) break; }
        const qq = q || el, qc = getComputedStyle(qq);
        /* centred words are measured by themselves: their line does not run to the block's edge */
        const centred = qc.textAlign === 'center' || getComputedStyle(pe).textAlign === 'center' || (cs.alignItems === 'center' && cs.flexDirection === 'column');
        if (!centred) rt = Math.max(rt, R(qq).right - parseFloat(qc.paddingRight) - parseFloat(qc.borderRightWidth)); }
      txt = txt || n.textContent.trim();
    }
    for (const c of el.querySelectorAll('button, input, select, textarea, svg, img')) { if (hidden(c) || getComputedStyle(c).position === 'absolute' || (c.matches('button') && !paintOf(c)) || (c.matches('svg, img') && c.closest('button, a') && el.contains(c.closest('button, a')))) continue; const q = R(c); if (!q.width) continue; t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); rt = Math.max(rt, q.right); }
    /* RE-POINTED 17 Nov 2026 (#762): a small painted mark with no words — an icon's disc, a face — is content the eye sees at
       the card's edge, as an svg is (Import's drop disc, Jambo's crew of faces) */
    for (const c of el.querySelectorAll('span, i, div')) { if (hidden(c) || c.textContent.trim() || !paintOf(c)) continue; const q = R(c); if (!q.width || q.width > 64 || q.height > 64 || q.width < 8) continue;
      t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); rt = Math.max(rt, q.right); }
    if (!isFinite(t) || !txt) continue;
    if (!isFinite(rt)) rt = r.right - (l - r.left);
    const room = { top: Math.round(t - r.top), bottom: Math.round(r.bottom - b), left: Math.round(l - r.left), right: Math.round(r.right - rt) };
    /* words that stop short of the right (a ragged line, nothing set to the right) say nothing of the right room */
    if (room.right > room.left + CARD_ROOM) room.right = room.left;
    /* AT LEAST 16 on every side; above equals below, left equals right */
    /* a card the layout stretches past its words (a panel filling its row) keeps its room under the words
       on purpose: its foot is measured only for the minimum */
    const par = el.parentElement, pcs = par ? getComputedStyle(par) : null;
    /* …and so is a frame far taller than its words (its foot room more than twice its top's) */
    const stretched = room.bottom > 2 * room.top + 8 || !!pcs && /flex|grid/.test(pcs.display) && (parseFloat(cs.flexGrow) > 0 || /stretch|normal/.test(cs.alignSelf + pcs.alignItems) && (pcs.display.includes('grid') || !/column/.test(pcs.flexDirection)) && [...par.children].some(k => k !== el && !hidden(k) && Math.abs(R(k).top - r.top) < 2));
    /* centred words far from both edges read as centred: the slack grows with the room (5%) */
    const near = (a, b2) => Math.abs(a - b2) <= Math.max(CARD_ROOM_SLACK, Math.min(a, b2) * 0.05);
    const bad = listGroup ? ['top', 'bottom', 'left', 'right'].some(k => room[k] < 0) : ['top', 'bottom', 'left', 'right'].some(k => room[k] < CARD_ROOM - CARD_ROOM_SLACK) || (!stretched && !near(room.top, room.bottom)) || !near(room.left, room.right);
    if (bad) out.room.push({ who: who(el), in: inside(el), text: txt.slice(0, 40), room });
  }
  { const seenRoom = new Set(); out.room = out.room.filter(x => { if (seenRoom.has(x.who)) return false; seenRoom.add(x.who); return true; }); }
  return out;
})()`;

/* ============================================================
   LEVEL WITH JAMBO'S PANEL (owner's list, 25 Oct 2026, item 12): where the two
   halves float, the page's first card starts on the panel's top line, and a
   page that fills the window ends on its foot line. Measured at the parent:
   the builder's panel started flush under the bar (8px above its head card),
   the Calendar ended 12px and Our paper 16px above the panel's foot. A list
   that is simply short ends where its rows end — only a gap of 1–24px is a
   page that MEANT to fill the window and stopped short.
   ============================================================ */
const LEVEL = `(() => {
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 40 && r.height > 40 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const panel = ['#ins-panel.is-jambo', '#ig-dock', '#st-side', '#tb-rail', '.cal-cop'].map(s => document.querySelector(s)).find(vis);
  if (!panel || innerWidth <= 1100 || document.querySelector('.hb-dark')) return null;
  const pr = panel.getBoundingClientRect();
  /* THE PAGE FRAME (the new look, as drawn 30 Oct 2026): the panel stands square against the bar and the window's foot and
     the page is one surface beside it, so there is no card to level; the Board's head is the white strip level with it.
     The frame's own measures are new-look-frame-verify's */
  if (document.documentElement.classList.contains('lg-new') && getComputedStyle(panel).borderTopLeftRadius === '0px'){
    /* RE-POINTED 17 Nov 2026 (#762): the old frame's own rule, now asked here too — a page a door (or an earlier measure)
       scrolled down is measured where it starts, not here; and a Board head under a page laid over it (a form, the side
       panel's own page) is not the page in front */
    if ([document.getElementById('hb-board'), document.getElementById('content-scroll')].some(el => el && el.scrollTop > 0)) return null;
    if (state.view !== 'dashboard' || document.querySelector('#modal-root .modal-in, [data-pd-mid]')) return null;
    const hd = document.getElementById('hb-bhead');
    return vis(hd) && panel.id === 'ig-dock' ? { dTop: Math.round(hd.getBoundingClientRect().top - pr.top), dBot: 0 } : null;
  }
  if (pr.top < 40 || pr.bottom > innerHeight) return null;
  /* a page a door scrolled down (Jambo's work lands on the Board's card) is measured where it starts, not here */
  if ([document.getElementById('content-scroll'), ...document.querySelectorAll('#content *')].some(el => el && el.scrollTop > 0 && !panel.contains(el))) return null;
  const cards = [...document.querySelectorAll('#content *, #page-head *')].filter(el => {
    if (!vis(el) || panel.contains(el) || el.contains(panel) || el.closest('#modal-root')) return false; const r = el.getBoundingClientRect(); if (r.right > pr.left + 2 || r.width < 200) return false;
    /* ONE SHEET (29 Oct 2026): a part joined under a head has square top corners and its round ones below */
    const cs = getComputedStyle(el); return cs.backgroundColor === 'rgb(255, 255, 255)' && Math.max(parseFloat(cs.borderTopLeftRadius) || 0, parseFloat(cs.borderBottomLeftRadius) || 0) >= 8; });
  const outer = cards.filter(c => !cards.some(o => o !== c && o.contains(c)));
  /* the builder's head card is a row drawn by a 6px ring (box-shadow), its painted edge outside its box */
  const strip = document.querySelector('#tb-page .tb-strip'); if (vis(strip) || (strip && strip.getBoundingClientRect().height > 0)) outer.push({ getBoundingClientRect: () => { const r = strip.getBoundingClientRect(); return { top: r.top - 6, bottom: r.bottom + 6 }; } });
  if (!outer.length) return null;
  const top = Math.min(...outer.map(c => c.getBoundingClientRect().top)), bot = Math.max(...outer.map(c => c.getBoundingClientRect().bottom));
  return { dTop: Math.round(top - pr.top), dBot: Math.round(pr.bottom - bot) };
})()`;

/* ============================================================
   THE PLACES — every page a person can open on a computer, by its own door.
   Each is guarded: a door that is not there reports, never throws.
   ============================================================ */
const PLACES = [
  /* (Home left this list with Home, 10 Nov 2026: the Board below is where you land) */
  /* Home remembers its face (placeResume): a Board place turns to the Board itself, whatever face the last place left */
  { k: 'board', name: 'Board', go: `setView('dashboard'); setTimeout(() => { try { hbSetFace('board'); } catch (_) {} }, 300)`, wait: `document.querySelector('#hb-board .hb-card')` },
  { k: 'board-sheet', name: 'Board · side list', go: `setView('dashboard'); try { hbSetFace('board'); } catch (_) {} setTimeout(() => { const el = [...document.querySelectorAll('svg.hb-svg [data-hb-dig], .hb-chart [data-hb-dig], .hb-chart-bars [data-hb-dig], .hb-ctab [data-hb-dig], .hb-small [data-hb-dig], .hb-stagebar [data-hb-dig], .hb-stagekey [data-hb-dig]')].find(e => !e.disabled); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, 600)`, wait: `document.querySelector('.hb-sheet tr[data-hb-sheet-c]')` },
  { k: 'board-card', name: 'Board · a row of the side list, landed on its Dossier', go: `setView('dashboard'); try { hbSetFace('board'); } catch (_) {} let t1 = 0; const w1 = setInterval(() => { const el = document.querySelector('.hb-stagekey [data-hb-dig="st:review"], [data-hb-dig="st:review"]'); if (!el && ++t1 < 40) return; clearInterval(w1); if (!el) { if (typeof pdOpenOnHome === 'function') pdOpenOnHome('MK-400', 'copilot'); return; } el.dispatchEvent(new MouseEvent('click', { bubbles: true })); let t2 = 0; const w2 = setInterval(() => { const tr = document.querySelector('.hb-sheet tr[data-hb-sheet-c="MK-400"]') || (t2 > 12 ? document.querySelector('.hb-sheet tr[data-hb-sheet-c]') : null); if (!tr && ++t2 < 40) return; clearInterval(w2); if (tr) tr.click(); else if (typeof pdOpenOnHome === 'function') pdOpenOnHome('MK-400', 'copilot'); }, 200); }, 200)`, wait: `document.querySelector('#pd-glance') && !document.querySelector('.hb-sheet')` },
  { k: 'contracts', name: 'Contracts', go: `setView('register')`, wait: `document.querySelector('#ct-place table, .reg-table, #ct-place')` },
  /* THE WALL (Round 1, 9 Nov 2026): Contracts as cards, chosen the way a person does, by its own button */
  { k: 'wall', name: 'Contracts · Wall', go: `setView('register'); let tw = 0; const ww = setInterval(() => { const b = document.querySelector('button[data-ct-show="wall"], button[data-ctf-show="wall"]'); if (!b && ++tw < 25) return; clearInterval(ww); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }, 200)`, wait: `document.querySelector('#ct-place .ig-wall, #ct-place .ct-wall, [data-reg-home][data-ct-show="wall"], button[data-ctf-show="wall"][aria-pressed="true"]')` },
  { k: 'paper', name: 'Workspace · a paper with its Dossier', go: `(() => { const c = state.contracts.find(c => c.status === 'Under Review') || state.contracts[0]; pdOpenOnHome(c.id, 'copilot'); })()`, wait: `document.querySelector('#ig-paper') && document.querySelector('#pd-glance')` },
  { k: 'checklist', name: 'Workspace · the Checklist', go: `(() => { const c = state.contracts.find(c => c.status === 'Under Review') || state.contracts[0]; pdOpenOnHome(c.id, 'doc'); })()`, wait: `document.querySelector('#pd-thread, #ig-dock [data-pd-tab]')` },
  { k: 'redlines', name: 'Workspace · Redlines', go: `(() => { const c = state.contracts.find(c => c.status === 'Under Review' && (c.changes || []).length) || state.contracts.find(c => c.status === 'Under Review') || state.contracts[0]; openRedlineWorkbench(c.id); })()`, wait: `document.querySelector('.rl-column, .rl-idx, #nego-send, .rl-card')` },
  { k: 'negotiations', name: 'Negotiations', go: `openNegotiations()`, wait: `document.querySelector('.ngl-page, #ngl-root, .ngl-head, .ngn-table, .ngn-ref, .ngn-nm')` },
  { k: 'calendar', name: 'Calendar', go: `setView('calendar')`, wait: `document.querySelector('#hb-cal .cal-week, #hb-cal')` },
  /* THE CALENDAR'S OTHER TABS (Round 1, 9 Nov 2026): the ghost in the owner's picture lived on Horizon, a tab no sweep visited */
  /* RE-POINTED 23 Nov 2026 (P-14, the Legora + Stripe way, owner: Build P-14): the new look's calendar is one page (.cal-page.is-ls), its Horizon a table */
  { k: 'calendar-month', name: 'Calendar · Month', go: `setView('calendar'); setTimeout(() => { calState.view = 'month'; renderCalendar(); }, 400)`, wait: `document.querySelector('.cal-page.is-ls .cls-mg') && typeof calView === 'function' && calView() === 'month'` },
  { k: 'calendar-week', name: 'Calendar · Week', go: `setView('calendar'); setTimeout(() => { calState.view = 'week'; renderCalendar(); }, 400)`, wait: `document.querySelector('.cal-page.is-ls #cal-ag') && typeof calView === 'function' && calView() === 'week'` },
  { k: 'calendar-horizon', name: 'Calendar · Horizon', go: `setView('calendar'); setTimeout(() => { calState.view = 'horizon'; renderCalendar(); }, 400)`, wait: `document.querySelector('.cal-page.is-ls .cls-t.is-hz, .cal-page.is-ls .cls-list.is-hz') && typeof calView === 'function' && calView() === 'horizon'` },
  /* Explorer's door (hbSetFace('explorer')) lands on the Insights view in this build; measured as it lands */
  { k: 'explorer', name: 'Explorer · where its door lands', go: `setView('dashboard'); setTimeout(() => { try { hbSetFace('explorer'); } catch (e) { hbOpenExplorer(); } }, 500)`, wait: `document.querySelector('#ig-page[data-hb-side="explorer"] svg, #ig-page[data-hb-side="explorer"] canvas, .igx-card, #ig-gwrap svg')` },
  { k: 'obligations', name: 'Obligations', go: `setView('obligations')`, wait: `document.querySelector('.obw-wk, #obw-root, .ob-list, .obn-list, .obn-g, .obn-none, .obt-cols')` },   /* RE-POINTED f1099: the page is now two columns (.obt-cols) */
  { k: 'approvals', name: 'Approvals', go: `setView('approvals')`, wait: `document.querySelector('.ap-page, #ap-root, .sap-page')` },
  { k: 'requests', name: 'Requests', go: `setView('intake')`, wait: `document.querySelector('.ik-page, #ik-root, .sap-page')` },
  { k: 'import', name: 'Import', go: `setView('migration')`, wait: `document.querySelector('#mig-drop, #mig-side')` },
  { k: 'paper-book', name: 'Our paper', go: `setView('templates')`, wait: `document.querySelector('.tpln5, .tpl-pf, #tpl-new, .tpl-shelf')` },
  /* the template's own page and the builder (25 Oct 2026): a template made for the sweep, nothing else saved */
  { k: 'template', name: "Our paper · a template's page", go: `(async () => { const t = window._tidyTpl || (window._tidyTpl = await api('templates', 'POST', { name: 'Warehousing Logistics Agreement — Nordvane Consumer Brands AB', description: 'Warehousing and logistics services, our standard', category: 'procurement' })); openTemplateLibDetail(t.template.id); })()`, wait: `document.querySelector('#tpl-dt .tpl-dt-line')` },
  { k: 'builder', name: 'Our paper · the builder', go: `(async () => { const t = window._tidyTpl || (window._tidyTpl = await api('templates', 'POST', { name: 'Warehousing Logistics Agreement — Nordvane Consumer Brands AB', category: 'procurement' })); const d = await api('templates/' + t.template.id); openTemplateBuilder(t.template.id, d.versions[0].id); })()`, wait: `document.querySelector('#tb-page #tb-rail, #tb-page .tb-strip')` },
  /* the Ladder (17 Nov 2026): Standards is its own page */
  { k: 'standards', name: 'Standards', go: `setView('playbook')`, wait: `document.querySelector('.ld-page .ld6-rung, .ld-page .ld-rung')` },   /* RE-POINTED (P-35, owner's pick 20 Nov 2026: Playbook the Legora + Stripe way): the ladder's rungs are .ld6-rung */
  { k: 'people', name: 'People', go: `setView('directory')`, wait: `document.querySelector('.dir-td-wrap, .dir-table, .sap-page')` },
  { k: 'customers', name: 'Customers', go: `setView('customers')`, wait: `document.querySelector('.cu-page, .cu-table, .sap-page')` },
  { k: 'mynotes', name: 'My notes', go: `setView('mynotes')`, wait: `document.querySelector('.mn-page, #mn-root, .sap-page')` },
  /* READS (The thread, 28 Oct 2026) */
  { k: 'reads', name: 'Reads', go: `setView('reads')`, wait: `document.querySelector('.rd-page, .rdn-page')` },
  /* THE PULSE BOARD (29 Oct 2026) */
  { k: 'jambo', name: "Jambo's house", go: `setView('jambo'); setTimeout(() => { const t = document.querySelector('[data-jh-tab="house"]'); if (t && t.getAttribute('aria-selected') !== 'true') t.click(); }, 400)`, wait: `document.querySelector('#jh-log, #jh-office, .jhn-card .jh-housecard, .jh-panel')` },
  /* RE-POINTED 22 Oct 2026 (Round A, the one desk): Jambo's work is the Board's Needs you card, its rows .nd-br */
  { k: 'agents', name: "Jambo's work", go: `hbOpenAgent()`, wait: `document.querySelector('#hm-agents .nd-br')` },
  { k: 'settings', name: 'Settings · You', go: `openSettingsAt('you')`, wait: `document.querySelector('#st-side, #stn-main, .stn-card')` },
  { k: 'company', name: 'Settings · Company', go: `openSettingsAt('company')`, wait: `document.querySelector('#st-side, #stn-main, .stn-card')` },
  { k: 'draft', name: 'New agreement · from a sentence', go: `setView('dashboard'); setTimeout(() => caDraftRun(caReadDraft("draft a warehousing contract with Lisa's Baby Care")), 600)`, wait: `document.querySelector('#na-root.na-one .na-closest .na-pick')` },
  { k: 'new', name: 'New agreement · the form', go: `openNewAgreement({ streamAsk: true })`, wait: `document.querySelector('#na-root')` },
  { k: 'brief', name: "Jambo's side panel", go: `setView('dashboard'); setTimeout(() => { try { aiSideToggle(true); } catch (e) { try { aiSideToggle(); } catch (_) {} } }, 400)`, wait: `document.querySelector('#ai-panel.is-in, #ai-panel[data-side], #ai-panel .jb-card')` },
];

const only = (process.env.HATI_TIDY_ONLY || '').split(',').map(s => s.trim()).filter(Boolean);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [], report = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 780 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e).slice(0, 180)));
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('#su-org', { timeout: 15000 });
    await page.fill('#su-org', 'Highland Corporate Ltd');
    await page.fill('#su-name', 'Amina Otieno');
    await page.fill('#su-email', 'admin@example.co.ke');
    await page.fill('#su-pass', 'adminpassword1');
    const sample = await page.$('#su-sample');
    if (sample && !(await sample.isChecked())) await sample.check();
    await page.click('#su-go');
    await page.waitForTimeout(3500);
    await page.keyboard.press('Escape').catch(() => {});
    /* THE NEW LOOK (31 Oct 2026): HATI_TIDY_NEW_LOOK=1 sweeps the same places with the admin's switch on, so the new
       frame is held to the same tidiness as today's look */
    if (process.env.HATI_TIDY_NEW_LOOK) await page.evaluate(async () => { if (typeof stPrefSet === 'function') await stPrefSet('newLook', true); if (typeof newLookApply === 'function') newLookApply(); });
    check('0 — signed in with the sample book', await drive(page, () => Array.isArray(state.contracts) && state.contracts.length > 5, undefined, false));
    /* THE OWNER'S OWN NAMES: the faults in both pictures are content-shaped —
       a long party name, a long paper name, a clause's name in capitals — and
       the sample book's short names never trip them. One deal and one standard
       with the owner's lengths join the book in the browser (nothing saved). */
    const seeded = await drive(page, () => {
      const base = state.contracts.find(c => c.status === 'Under Review') || state.contracts[0]; if (!base) return false;
      const iso = off => new Date(Date.now() + off * 86400000).toISOString();
      const ch = (i, label) => ({ id: 'TIDY-CH-' + i, clauseId: 'cl-' + i, clauseLabel: label, authorSide: 'counterparty', status: 'pending', createdAt: iso(-3 - i), withdrawn: false, op: 'edit', bodyHtml: '<p>x</p>' });
      const c = Object.assign({}, JSON.parse(JSON.stringify(base)), { id: 'MK-400', contractNo: 'MK-400', name: 'Master Supply and Distribution Agreement — Nordvane Consumer Brands AB', counterparty: 'Nordvane Consumer Brands AB',
        status: 'Under Review', value: 185000000, metadata: Object.assign({}, base.metadata || {}, { value: 185000000, currency: 'SEK' }), expiry: '2028-12-31', _loaded: true, _light: false,
        changes: [ch(1, 'Clause 20 · LIMITATION OF LIABILITY AND INDEMNIFICATION'), ch(2, 'Clause 7 · INVOICING AND PAYMENT TERMS'), ch(3, 'Clause 12 · TERMINATION FOR CONVENIENCE'), ch(4, 'Clause 3 · EXCLUSIVITY AND MINIMUM PURCHASE')],
        negotiation: Object.assign({}, base.negotiation || {}, { round: 1, rounds: [{ n: 1, changes: [] }], turn: 'owner' }) });
      state.contracts.unshift(c);
      state.settings = state.settings || {}; state.settings.customTemplates = (state.settings.customTemplates || []).concat([
        { id: 'tidy-wla', name: 'Warehousing Logistics Agreement', description: 'Warehousing and logistics services, our standard', format: 'rich', body: '<p>1. Parties</p><p>2. Services</p>', fields: [] },
        { id: 'tidy-saas', name: 'Software as a Service Agreement', description: 'SaaS subscription on our paper', format: 'rich', body: '<p>1. Parties</p><p>2. Services</p>', fields: [] }]);
      return true;
    }, undefined, false);
    check('0 — the owner-length names are on the book', seeded);

    for (const S of SCREENS) {
      await page.setViewportSize({ width: S.w, height: S.h });
      for (const P of PLACES) {
        if (only.length && !only.includes(P.k)) continue;
        /* back to a clean footing between places: every pop-up and sheet away */
        await page.keyboard.press('Escape').catch(() => {});
        await page.keyboard.press('Escape').catch(() => {});
        await drive(page, () => { try { closeModal && closeModal(); } catch (_) {} try { const x = document.querySelector('.hb-sheet [data-hb-sheet-x]'); if (x) x.click(); } catch (_) {} try { if (typeof aiSideToggle === 'function' && document.querySelector('#ai-panel.is-in')) aiSideToggle(false); } catch (_) {} }, undefined, null);
        const opened = await drive(page, P.go, undefined, 'threw');
        const there = await waitFor(page, P.wait);
        await settle(page);
        await page.mouse.move(2, S.h - 4).catch(() => {});
        const shot = `${S.k}-${P.k}.png`;
        await page.screenshot({ path: path.join(OUT, shot) }).catch(() => {});
        const m = await drive(page, MEASURE, undefined, null);
        const row = { screen: S.k, w: S.w, h: S.h, place: P.k, name: P.name, there, opened: opened !== 'threw', shot, m };
        report.push(row);
        if (!there) { const st = await drive(page, () => ({ sheet: !!document.querySelector('.hb-sheet'), page: (document.querySelector('#dk-page') || {}).textContent, glance: !!document.querySelector('#pd-glance'), view: state.view }), undefined, null);
          check(`${S.k} · ${P.name} — the door opened`, false, (opened === 'threw' ? 'the door threw: ' + blocked[blocked.length - 1] : 'the page did not paint what the probe waits for') + ' · ' + JSON.stringify(st)); continue; }
        if (!m) { check(`${S.k} · ${P.name} — measured`, false, 'the probe threw'); continue; }
        if (process.env.HATI_TIDY_DEBUG) console.log('      tally', JSON.stringify(m.tally));
        const n = m.spill.length + m.cut.length + m.squeeze.length + m.overlap.length + m.scrollX.length;
        check(`${S.k} · ${P.name} — tidy`, n === 0, n ? `${m.scrollX.length} sideways · ${m.cut.length} cut · ${m.squeeze.length} squeezed · ${m.spill.length} spilt · ${m.overlap.length} overlapping` : `${m.counted} things looked at`);
        for (const x of m.scrollX) console.log(`      SIDEWAYS  ${x.who}${x.in ? ' in ' + x.in : ''} · ${x.by}px wider than its room`);
        for (const x of m.cut) console.log(`      CUT       "${x.text}" ${x.who} in ${x.in} · ${x.by}px lost`);
        for (const x of m.squeeze) console.log(`      SQUEEZED  "${x.text}" ${x.who} in ${x.in} · on ${x.lines} lines in a ${x.h}px box`);
        for (const x of m.spill) console.log(`      SPILT     "${x.text}" ${x.who} past ${x.in} by ${x.by}px`);
        for (const x of m.overlap) console.log(`      OVERLAP   "${x.a}" × "${x.b}" (${x.who}) in ${x.in}${process.env.HATI_TIDY_DEBUG ? ' · a=' + x.ar + ' b=' + x.br + ' top=' + x.top : ''}`);
        if (m.room) check(`${S.k} · ${P.name} — 16px inside every card`, !m.room.length, m.room.length ? `${m.room.length} kind(s) of card` : undefined);
        for (const x of (m.room || [])) console.log(`      ROOM      "${x.text}" ${x.who} in ${x.in} · top ${x.room.top} bottom ${x.room.bottom} left ${x.room.left} right ${x.room.right}`);
        const L = await drive(page, LEVEL, undefined, null);
        if (L) check(`${S.k} · ${P.name} — level with Jambo's panel`, Math.abs(L.dTop) <= 1 && !(L.dBot > 1 && L.dBot <= 24), `top ${L.dTop >= 0 ? '+' : ''}${L.dTop}px · foot ${L.dBot}px above the panel's`);
        /* AFTER MOTION: the same tidiness once the page has moved — a scroll, then a tab */
        row.motion = {};
        for (const [mk, MOVE, said] of [['scroll', SCROLL_ONE, 'after a scroll of'], ['tab', TAB_SWITCH, 'after pressing']]) {
          const res = await drive(page, MOVE, undefined, null);
          if (!res) continue;
          const what = typeof res === 'object' ? res.word : res, back = typeof res === 'object' ? res.back : '';
          await settle(page);
          const m2 = await drive(page, MEASURE, undefined, null);
          if (back) { await drive(page, TAB_RESTORE, back, null); await page.waitForTimeout(300); }
          if (!m2) { check(`${S.k} · ${P.name} — measured ${said} ${what}`, false, 'the probe threw'); continue; }
          const n2 = m2.spill.length + m2.cut.length + m2.squeeze.length + m2.overlap.length + m2.scrollX.length;
          row.motion[mk] = { what, m: m2 };
          if (n2 || process.env.HATI_TIDY_DEBUG) await page.screenshot({ path: path.join(OUT, `${S.k}-${P.k}-${mk}.png`) }).catch(() => {});
          check(`${S.k} · ${P.name} — tidy ${said} ${what}`, n2 === 0, n2 ? `${m2.scrollX.length} sideways · ${m2.cut.length} cut · ${m2.squeeze.length} squeezed · ${m2.spill.length} spilt · ${m2.overlap.length} overlapping` : `${m2.counted} things looked at`);
          for (const x of m2.scrollX) console.log(`      SIDEWAYS  ${x.who}${x.in ? ' in ' + x.in : ''} · ${x.by}px wider than its room`);
          for (const x of m2.cut) console.log(`      CUT       "${x.text}" ${x.who} in ${x.in} · ${x.by}px lost`);
          for (const x of m2.squeeze) console.log(`      SQUEEZED  "${x.text}" ${x.who} in ${x.in} · on ${x.lines} lines in a ${x.h}px box`);
          for (const x of m2.spill) console.log(`      SPILT     "${x.text}" ${x.who} past ${x.in} by ${x.by}px`);
          for (const x of m2.overlap) console.log(`      OVERLAP   "${x.a}" × "${x.b}" (${x.who}) in ${x.in}`);
        }
      }
    }
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
    check('every probe ran', blocked.length === 0, blocked.join(' | ') || undefined);
    check('no page errors', errors.length === 0, errors.join(' | ') || undefined);
  } finally {
    await browser.close(); await h.stop();
  }
  console.log(`\n${pass} passed, ${fail} failed — shots and report.json in ${OUT}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
