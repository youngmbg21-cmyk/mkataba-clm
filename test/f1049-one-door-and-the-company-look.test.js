/* f1049 — ONE DOOR TO START, AND THE COMPANY LOOK (owner's yes to each drawing, 14 Nov 2026: "Build but reserve our paper
   for last"):
     1 the Board: Draft agreement is a green pill the size of its neighbours, and "draft" leads the links above Jambo's box
     2 the New agreement page: From scratch is the third tab, drawn only with the right to write new paper; it shows the
       four starts in the page ("From nothing" first) and a start's Back and Cancel come back to it
     3 the Builder: one whole paper, no Branding bar, Jambo's panel the normal 384
     4 Publish: one clear choice, Use our company look or Design it now; the design step dresses one paper and never writes
       the company look; then Draft a contract from it opens New agreement with the paper chosen
     5 the server: the company look is an admin's; looks by stream; which look wins (paper, stream, company); a contract's
       look follows its stream until it is signed; Use the company look puts a paper back (admin only)
     6 Settings, How our contracts look (the Legora way): the page, its sentence read without AI, its admins-only Save
     7 the send screen, Four steps: 1 To · 2 What goes · 3 What they can do · 4 How it goes, a step opens in place
   At the parent every part fails: none of these names or rules exist there.
   Run: node --test test/f1049-one-door-and-the-company-look.test.js */
/* RE-POINTED 28 Nov 2026 (layers, f1281): a page resting under a pop-up keeps its look, so these rules name #modal-under beside #modal-root */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CSS = read('index.html');
const body = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); return src.slice(i, src.indexOf('\n}', i) + 2); };
const EN = require('../js/i18n.js').STRINGS.en, SV = require('../js/i18n.js').STRINGS.sv;

test('f1049 (1) the Board: Draft agreement green and the size of its neighbours; "draft" first above Jambo\'s box', () => {
  const HB = read('js/views/homeboard.js');
  assert.match(body(HB, 'hbDraftBtnHtml'), /class="hb-btn is-sm hb-draft-go"/);
  assert.doesNotMatch(body(HB, 'hbDraftBtnHtml'), /is-primary/, 'not the black button');
  /* RE-POINTED 1 Dec 2026 (owner: "discover should be the lighter green and draft should be the solid green") */
  assert.match(CSS, /\.hb-btn\.hb-draft-go\{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;flex:none;background:var\(--accent-ink\);color:var\(--color-surface\)/);
  assert.match(read('js/flowmap.js'), /k: 'board'[\s\S]{0,400}d: \['draft', 'ourpaper', 'contracts', 'explorer', 'calendar'\]/);
});

test('f1049 (2) New agreement: From scratch is the third tab, only with the right, its four starts in the page', () => {
  const W = read('js/wizard.js');
  assert.match(body(W, 'naNewPaperOk'), /mayMakeNewPaper\(\)/, 'drawn only for a person with the new-paper grant');
  assert.match(body(W, 'naNewPaperDoorHtml'), /if\(!naNewPaperOk\(\)\) return '';/);
  assert.match(W, /\$\{naNewPaperDoorHtml\(\)\}<\/div>/, 'the third tab beside Our paper and Their paper');
  assert.match(body(W, 'naNewPaperPaneHtml'), /window\.NS_STARTS\.map/, 'the same four starts the new-standard question offers');
  assert.match(body(W, 'naNewPaperGo'), /openNewStandard\(\{ start:k\|\|'scratch', back, host(?:, pick:\(x&&x\.pick\)\|\|null)?(?:, said, tab:\(x&&x\.tab\)\|\|null)?(?:, req:\(x&&x\.req\)\|\|_naReq\|\|null)? \}\)/); /* RE-POINTED 17 Nov 2026 (f1091 (8)): a door may name the paper; 23 Nov 2026 (one door): the sentence and the tab ride along; 2 Dec 2026 (f1416): the request too */
  assert.match(body(W, 'naNewPaperGo'), /openNewAgreement\(\{ newPaper:true \}\)/, 'Back comes to this tab');
  assert.match(W, /if\(o&&o\.newPaper\)(?:\{ )?naNewPaperShow\(root,true\);/);
  const NS = read('js/views/newstandard.js');
  assert.match(NS, /_nsFrom = typeof opts\.back === 'function' \? opts\.back : null;/);
  assert.match(NS, /const nsBack = \(\) => \{[^}]*if \(typeof _nsFrom === 'function'\) return _nsFrom\(\);/);
  assert.equal(EN.ns_scratch, 'From nothing'); assert.equal(EN.na_tab_newpaper, 'Create a template'); /* RE-POINTED 23 Nov 2026: the owner named the tab */
  assert.ok(SV.ns_scratch && SV.na_tab_newpaper, 'both books');
});

test('f1049 (2b) each start opens INSIDE New agreement\'s From scratch tab, never a pop-up over the Board; Back brings the four starts back', () => {
  /* owner, 14 Nov 2026: "this pop up is appearing in the board page as opposed to staying in the new agreement page" */
  const W = read('js/wizard.js'), NS = read('js/views/newstandard.js'), LB = read('js/views/library.js');
  assert.match(body(W, 'naNewPaperGo'), /const host=document\.getElementById\('na-np'\);/, 'the place is the tab itself');
  assert.match(body(W, 'naNewPaperGo'), /if\(k==='cp'\)\{ if\(typeof nsHostSet==='function'\) nsHostSet\(host\);/, 'the other side\'s paper is drawn in the tab too');
  for (const f of ['nsOpenScratch', 'nsOpenTemplate', 'nsOpenContract']) {
    assert.match(body(NS, f), /nsMount\(`/, f + ' draws through the one mount');
    assert.doesNotMatch(body(NS, f), /openModal\(`/, f + ' never opens its own pop-up');
  }
  assert.match(body(NS, 'nsMount'), /if \(!nsHostOn\(\)\) \{ openModal\(html, opts\); return; \}/, 'anywhere else, the pop-up as before');
  assert.match(body(NS, 'nsMount'), /removeAttribute\('data-dlg-cancel'\)/, 'the page\'s Escape stays the page\'s');
  assert.match(body(NS, 'nsHostBack'), /_nsHost\.innerHTML = _nsHostWas;/, 'Back puts the four starts back');
  assert.match(NS, /const nsBack = \(\) => \{[^}]*if \(nsHostBack\(\)\) return;/);
  assert.match(LB, /\(typeof window\.nsMount==='function'\?window\.nsMount:openModal\)\(`/, 'the paste door through the same mount');
  assert.match(LB, /'ct-cancel'\)\.addEventListener\('click',\(\)=>\{[^}]*window\.nsHostBack\(\)\) return; closeModal\(\);/);
  assert.match(W, /root\.addEventListener\('click',e=>\{ if\(!e\.target\.closest\|\|!e\.target\.closest\('#na-np-go'\)\) return;/, 'Continue still works after Back redraws it');
  assert.match(body(W, 'naNewPaperShow'), /if\(!on && typeof nsHostBack==='function'\) nsHostBack\(\);/, 'leaving the tab puts the starts back');
});

test('f1049 (3) the Builder: one whole paper, no Branding bar, Jambo the normal width', () => {
  const TB = read('js/views/templatebuilder.js');
  assert.doesNotMatch(TB, /id="tb-branding"/);
  /* RE-POINTED 23 Nov 2026 (the Builder L+S): the empty paper's one line stands, or Jambo's proposal drawn faint */
  assert.match(TB, /if \(!_tb\.blocks\.length\) \{[\s\S]{0,600}<p class="tb-empty-line">\$\{esc\(i18t\('tb_empty_paper'\)\)\}/);
  assert.match(CSS, /html\.lg-new #tb-page #tb-paper\{aspect-ratio:1 \/ 1\.4142\}/);
  assert.match(CSS, /grid-template-columns:minmax\(0,1fr\) calc\(384px - var\(--page-pad-x\)\)/);
  assert.match(TB, /const TB_SPLIT_KEY = 'hati\.v1\.tbLeftFrac2';/, 'an old wide drag is forgotten once');
});

test('f1049 (4) Publish: one clear choice; the design step dresses one paper; then Draft a contract from it', () => {
  const TB = read('js/views/templatebuilder.js');
  assert.match(body(TB, 'tbPublishGo'), /return tbLookAsk\(\);/);
  /* RE-POINTED 23 Nov 2026 (Publish is one pop-up in three steps): the choice is drawn by tbPubOpts' second step and
     pressed in tbPubWire; the landing's Draft a contract from it is wired there too */
  const L = body(TB, 'tbPubOpts') + body(TB, 'tbPubWire');
  assert.match(body(TB, 'tbLookAsk'), /tbPubOpts\(2, st\)/);
  assert.match(L, /row\('company', i18t\('tb_look_company'\)/); assert.match(L, /row\('design', i18t\('tb_look_design'\)/);
  assert.match(L, /\{ changeNote, design: null \}/, 'the company look: this paper wears no look of its own');
  assert.match(L, /tbPublishedLand\(_tb\.tid, st\.name, r\.versionNumber\)/);
  /* RE-POINTED 3 Dec 2026: the From nothing pop-up's facts fill the form's boxes where there are any */
  /* the words carried onto the chosen paper lose "from scratch" (MK-527 fix 6), so a re-read never loops back */
  /* RE-POINTED 5 Dec 2026 (MK-527): the words, without "from scratch", go with their reading */
  assert.match(L, /const asked = typeof scratchWordsOff === 'function' \? scratchWordsOff\(\(_tb && _tb\.said\) \|\| ''\)/);
  assert.match(L, /openNewAgreement\(\{ pick: \{ kind: 'lib', id: tid \}, \.\.\.\(Object\.keys\(prefill\)\.length \? \{ prefill, asked, \.\.\.\(words \? \{ words \} : \{\}\) \} : \{\}\) \}\)/);
  const DS = read('js/views/designstep.js');
  /* RE-POINTED 24 Nov 2026 (review: the look goes through the one writer that sends it for a second admin's yes when
     needed, lookSaveOrSend; still only when not publishing one paper) */
  assert.match(DS, /if \(_ds\.mode !== 'publish' && await lookSaveOrSend\(dsOrgPayload\(\)\) === 'sent'\)/, 'publishing one paper never writes the company look');
  assert.doesNotMatch(DS, /id="ds-default"/, 'the make-it-the-company-default tick is gone');
  assert.match(DS, /tbPublishedLand\(tid, tname, vn\)/);
});

describe('f1049 (5) the server: the look is an admin\'s, looks by stream, which wins, follows the stream until signed', () => {
  let h, W;
  before(async () => { h = await H.startHati({ HATI_AGENTS_AUTO: 'off' }); W = await H.seedWorkspace(h); });
  after(async () => { if (h) await h.stop(); });

  test('an Editor who moves the look is refused with where to go; an admin saves it, with looks by stream', async () => {
    const r = await W.unrestricted.raw('/api/org/branding', { method: 'PUT', body: { designId: 'modern-minimal' } });
    assert.equal(r.status, 403); assert.match(String((r.json || {}).error || ''), /How our contracts look/);
    const ok = await W.admin.raw('/api/org/branding', { method: 'PUT', body: { designId: 'classic-letterhead', streamLooks: { proc: { designId: 'modern-minimal' } } } });
    assert.equal(ok.status, 200);
    const got = await W.admin.json('/api/org/branding');
    assert.equal(got.branding.designId, 'classic-letterhead');
    assert.deepEqual(got.streamLooks, { proc: { designId: 'modern-minimal', structureId: null, logoPosition: null, accentColor: null } });
    const bad = await W.admin.raw('/api/org/branding', { method: 'PUT', body: { streamLooks: { proc: { designId: 'no-such' } } } });
    assert.equal(bad.status, 400, 'an unknown design is said, never dropped');
  });
});

test('f1049 (5b) which look wins, and a move before signing follows the stream (the server\'s readings)', () => {
  const S = read('server/server.js');
  const look = body(S, 'srvLookOf');
  assert.ok(look.indexOf("lookFrom: 'paper'") < look.indexOf("lookFrom: 'stream'") && look.indexOf("lookFrom: 'stream'") < look.indexOf("lookFrom: 'company'"), 'paper, then stream, then company');
  const f = body(S, 'srvLookFollowStream');
  assert.match(f, /next\.branding\.lookFrom === 'paper' \|\| anySignatureRow\(next\) \|\| next\.execution \|\| next\.status === 'Signed'/, 'a paper\'s own look and anything signed stay put');
  assert.match(f, /if \(!next\.libraryTemplateId\) return null;/, 'the other side\'s paper is never dressed');
  assert.match(S, /if \(prev\) \{ const moved = srvLookFollowStream\(prev, c\); if \(moved\) c\.branding = moved; \}/);
  assert.match(S, /\.\.\.srvLookOf\(branding, tplDesign, folder\) \} : null,/, 'a new contract from a standard takes its look the same way');
  assert.match(S, /app\.put\('\/api\/templates\/:id\/look', auth, admin, passwordCurrent,/, 'Use the company look: admins only');
});

test('f1049 (6) Settings, How our contracts look: its page, a sentence read without AI, admins only', () => {
  const ST = read('js/views/settings.js');
  /* RE-POINTED 22 Nov 2026: the access check added its page ('guard') after 'look' — the claim is that 'look' is a page */
  assert.match(ST, /const ST_PAGES=\['team','sheet','roles','streams','data','panel','look'(,'[a-z]+')*\];/);
  assert.match(ST, /if\(_stPage==='look'\) return \(typeof window\.clPageHtml==='function'\)\?window\.clPageHtml\(\):'';/);
  assert.match(ST, /\{ key:'company-look', what:/, 'the Editor\'s lost door is a named closure');
  const sb = { window: {}, i18t: k => k };
  const DS = read('js/views/designstep.js');
  assert.match(body(DS, 'clPageHtml'), /clAdmin\(\)/, 'Save only for an admin');
  /* the sentence reader, run */
  const fn = new Function('DS_ACCENTS', 'DOC_DESIGNS', 'DOC_STRUCTURES', 'i18t', body(DS, 'clReadLook').replace('function clReadLook', 'return function') .replace(/^/, `const CL_ACCENTS = DS_ACCENTS.map(([hex, , word]) => [hex, word]); const CL_POS_WORD = { 'top-left': 'l', 'top-center': 'c', 'top-right': 'r', footer: 'f' };\n`));
  const ACC = [['#0f766e', 'Teal', 'teal'], ['#004c78', 'Navy', 'navy'], ['#1e3a8a', 'Royal blue', 'blue'], ['#1f5d3a', 'Forest', 'green'], ['#8e3550', 'Claret', 'claret'], ['#9a4a1f', 'Rust', 'rust'], ['#5b3a6e', 'Aubergine', 'purple'], ['#37474f', 'Slate', 'slate']];
  const read1 = fn(ACC, [{ id: 'formal-legal', name: 'Formal Legal' }, { id: 'modern-minimal', name: 'Modern Minimal' }], [{ id: 'two-column', name: 'Two Columns' }], k => k);
  const r = read1('use our navy and put the logo on the left, formal legal, two columns');
  assert.deepEqual(r.got, { accentColor: '#004c78', logoPosition: 'top-left', designId: 'formal-legal', structureId: 'two-column' });
  assert.deepEqual(read1('make it nicer').said, [], 'nothing read, nothing changed');
  void sb;
});

test('f1049 (7) the send screen, Four steps', () => {
  const C = read('js/core.js');
  assert.match(C, /const SH_STEPS=\[\['to','\.sh-lt-to','sh_st_to'\],\['what','#sh-lt-what-row','sh_st_what'\],\['can','#sh-lt-can-row','sh_st_can'\],\['by','#sh-lt-by-row','sh_st_by'\]\];/);
  assert.match(body(C, 'shareLetterPaint'), /shareStepsArrange\(host\);/);
  assert.match(body(C, 'shareStepsAddNew'), /data-sh-more="\$\{esc\(email\)\}"/, 'a new person is one more ticked person (shareMoreChosen sends them)');
  assert.match(body(C, 'shareStepsDrop'), /_shSetMain\(next\.getAttribute\('data-sh-more-name'\)\|\|'', next\.getAttribute\('data-sh-more'\)\)/, 'taking the main person off promotes the next');
  assert.match(CSS, /#sh-letter\.sh-lt\.is-steps \.sh-st:not\(\.is-open\) > \.sh-lt-v\{display:none\}/, 'a closed step shows only its line');
  assert.equal(EN.sh_st_what, 'What goes'); assert.ok(SV.sh_st_what);
  assert.match(body(C, 'shareStepsArrange'), /subj\.style\.padding='4px 0'; subj\.style\.border='0';/, 'the Subject a plain line, level with To and From');
});

test('f1049 (8) Our paper, the Legora way: one ask box, the streams on one line with More, a quoted first line, uses on the right; no New standard here', () => {
  const L = read('js/views/library.js');
  /* RE-POINTED 17 Nov 2026 (Our paper: Shelves, then the Legora way): the folder's list leads with the one filter line, then the chips */
  const H = body(L, 'tplnListHtml');
  /* RE-POINTED (P-34, owner's pick 20 Nov 2026: Our paper the Legora + Stripe way): the ask box and the chips (+ Shelf,
     + Kind; on a shelf the shelves as chips) lead the list, from the one filter line; the "N more" stream chips went into + Shelf */
  assert.match(H, /\$\{tplnFilterLineHtml\(rows, shelves\)\}/, 'the ask box and the chips lead the list');
  assert.match(body(L, 'tplnFilterLineHtml'), /data-tpln-shelfchip/, 'the shelves are chips');
  assert.doesNotMatch(H, /data-tpln-new/, 'no New standard on Our paper: From scratch starts on the New agreement page');
  assert.match(L, /\$\{canManage&&!\(typeof newLookOn==='function'&&newLookOn\(\)\)\?`<button id="tpl-new"/, 'the head\'s New standard contract steps aside in the new look');
  const R = body(L, 'tplnRowHtml');
  /* RE-POINTED 21 Nov 2026 (P-34, as drawn): "§ 1 ·" in the body's small grey type, then the paper's words */
  assert.match(R, /<span class="tpln-q"><small>§ 1 ·<\/small> “/, "the first line quoted");
  assert.match(R, /<span class="tpln6-ub">/, 'drafted from it: a small bar and the number');
  /* the need is read without AI: small words dropped, a word by its stem, ANY word on the paper */
  const src = L.slice(L.indexOf('const TPLN_STOP'), L.indexOf('\n', L.indexOf('const TPLN_STOP'))) + '\n' + body(L, 'tplnMatches');
  const match = new Function('_tplPf', src + '; return tplnMatches;');
  const m = match({ ls: '', lq: 'a lease for a warehouse' });
  assert.equal(m('warehousing & cold-chain agreement warehousing', 'wh'), true);
  assert.equal(m('distributor agreement sales', 'sl'), false);
  assert.equal(match({ ls: 'wh', lq: '' })('anything', 'pr'), false, 'a stream chip narrows to its stream');
});

test('f1049 (9) the four starts as picked: three the Legora way, From nothing the Shelf, their paper kept as theirs', () => {
  /* owner's picks by name, 14 Nov 2026: Legora for From a template you have, From one of our contracts and The other
     side's paper; the Shelf for From nothing, the sections kept on its paper before the Builder opens holding them */
  const NS = read('js/views/newstandard.js'), W = read('js/wizard.js'), TB = read('js/views/templatebuilder.js');
  assert.match(body(NS, 'nsOpenScratch'), /if \(nsLgOn\(\)\) return nsLgScratch\(o\);/);
  assert.match(body(NS, 'nsOpenTemplate'), /if \(nsLgOn\(\)\) return nsLgTemplate\(o\);/);
  assert.match(body(NS, 'nsOpenContract'), /if \(nsLgOn\(\)\) return nsLgContract\(\);/);
  assert.match(NS, /const nsLgOn = \(\) => nsHostOn\(\) && typeof newLookOn === 'function' && !!newLookOn\(\);/, 'only in the tab, in the new look');
  /* one act each, shared with the pop-up */
  assert.match(body(NS, 'nsLgTemplate'), /nsTplMake\(tab, data\)/);
  assert.match(body(NS, 'nsLgContract'), /nsCtrMake\(c\)/);
  assert.match(body(NS, 'nsLgTemplate'), /nsLgChipsHtml\(counts, st\.ls, st\.more, builtins\.length\)/, 'the streams as chips, More for the rest');
  assert.match(body(NS, 'nsLgRowHtml'), /data-nsl-go=/, 'the act sits in the chosen row');
  /* the Shelf: named from the words, the same list the Builder would draw, the unticked named, added at once */
  assert.match(body(NS, 'nsLgScratch'), /nsNameFromSentence\(st\.said\)/);
  assert.match(body(NS, 'nsLgScratch'), /tbOutlineFrom\(d, st\.said\)\.sections/);
  assert.match(body(NS, 'nsLgScratch'), /off, extra: st\.extra\.filter\(x => x\.on\)[^\n]*add: !!d, walk/);
  assert.match(body(TB, 'tbStartWith'), /st\.off\.map\(h => String\(h \|\| ''\)\.trim\(\)\.toLowerCase\(\)\)/);
  assert.match(TB, /_tb\.start\.kind === 'scratch' && _tb\.start\.add[\s\S]{0,160}tbOutlineAdd\(\{ walk: _tb\.start\.walk !== false \}\)/);
  /* their paper: whose it is kept, read off their own words where written there, never guessed */
  assert.match(body(NS, 'nsOpenTheirs'), /theirs: true, party: st\.party/);
  const party = new Function(body(NS, 'nsTheirParty') + '; return nsTheirParty;')();
  assert.equal(party('These Terms are made between Coldline Logistics Ltd and the Customer.'), 'Coldline Logistics Ltd');
  assert.equal(party('These Terms apply to every Customer.'), '', 'nothing written, nothing guessed');
  assert.match(body(W, 'naNewPaperGo'), /nsLgOn\(\)&&typeof nsOpenTheirs==='function'\) return nsOpenTheirs\(\);/);
  /* their papers are not our paper: listed on Their paper with the company, chosen there, the company filled in */
  assert.match(W, /const mineOf=\(\)=>allMine\(\)\.filter\(t=>!t\.theirs\);/);
  assert.match(W, /const keptOf=\(\)=>allMine\(\)\.filter\(t=>t\.theirs\);/);
  assert.match(W, /paper='kept'; pick\('mine', t\.id, t\.party\?\{ counterparty:t\.party \}:null\);/);
  assert.match(body(NS, 'nsOpenTheirs'), /openNewAgreement\(\{ paper: 'kept', kept: id/, 'Draft on it now lands on Their paper with it chosen');
  assert.match(CSS, /#na-root\.na-one\[data-paper="kept"\] #na-theirs\{display:block\}/);
  for (const k of ['nsl_tpl_ph', 'nsl_ctr_go', 'nsl_new_note', 'nsl_cp_whose', 'nsl_cp_save', 'nsl_cp_draft', 'na_kept_cap']) assert.ok(EN[k] && SV[k] && EN[k] !== SV[k], k + ' in both books');
});

test('f1049 (10) From nothing\'s kept sections: a contents page on one paper size, the list scrolling inside; Jambo\'s panel says what it is made of', () => {
  /* owner, 14 Nov 2026: "the paper should stay the same size, if there are more clauses, they should go on a scroll.
     the jambo panel is too empty for my comfort"; and "the line across should be on the same level" */
  const NS = read('js/views/newstandard.js'), PD = read('js/paperdesk.js'), TB = read('js/views/templatebuilder.js');
  assert.match(CSS, /html\.lg-new \.nss-pg\{height:430px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden\}/, 'one paper size, both steps');
  assert.match(CSS, /html\.lg-new \.nss-tl\{flex:1;min-height:0;overflow-y:auto/, 'the contents scroll inside the paper');
  assert.match(body(NS, 'nsLgScratch'), /class="nss-tl" id="nss-tl"/);
  assert.match(body(NS, 'nsLgScratch'), /data-nss-pick=/, 'a name pressed shows it beside');
  assert.match(body(NS, 'nsShelfPanelHtml'), /tbCoverageOf\(on\.map\(o => \(\{ head: o\.x\.heading, text: o\.x\.heading, s: o\.i \}\)\), key\)/, 'Our standards read as the Builder reads them');
  assert.match(body(NS, 'nsShelfPanelHtml'), /tbLibraryFor\(x\.heading\)/, 'a library section quotes its first line');
  assert.match(PD, /if \(typeof nsShelfPanelHtml === 'function'\)\{ const sh = nsShelfPanelHtml\(\); if \(sh\) return/, 'the panel beside the sheet');
  assert.match(body(TB, 'tbStartWith'), /Array\.isArray\(st\.extra\)/, 'a standard added on the paper reaches the Builder');
  assert.match(CSS, /html\.lg-new :is\(#modal-root,#modal-under\) \.modal-in:has\(#na-root\.na-one\) \.dlg-pg-head\.dlg-pg-head\{padding-top:14px;padding-bottom:14px\}/, 'the head is Jambo\'s head\'s height');
  for (const k of ['nsl_contents', 'nsj_std_h', 'nsj_then', 'nsj_add', 'nsj_from_lib']) assert.ok(EN[k] && SV[k] && EN[k] !== SV[k], k + ' in both books');
});
