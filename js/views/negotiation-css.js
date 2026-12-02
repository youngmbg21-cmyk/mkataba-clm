// HaTi — the negotiation page's STYLESHEETS, lifted out of js/views/negotiation.js
// on 21 Aug 2026.
//
// WHY THESE TWO AND NOT SOMETHING ELSE. The file they came from is 14,770 lines
// and every reader of it pays for that. It was measured for a seam rather than
// cut where it looked tidy: of its 308 top-level names 111 are private helpers,
// and those are spread evenly through the whole thing, so almost any boundary
// slices through one and turns a private helper into a global by force.
//
// These two are the exception, and the measurement is the reason they are here:
// negoStyleHtml and redlineLayoutCss reference NOTHING else in that file — not
// one identifier, once comments are discounted — and are called from exactly
// three places, at runtime rather than at load. They are 3,096 lines of CSS
// string with an interface of two names. That is a seam; the rest of the file
// is a knot, and pretending otherwise is how a refactor becomes an outage.
//
// HOW THE NAMES STILL RESOLVE. Both were already published to window by that
// file, and both are still published here, so every existing bare call reaches
// them exactly as before. index.html loads this through js/app.js's import list
// AHEAD of views/negotiation.js — order matters only because a reader expects
// the sheet to be defined before the page that draws it, not because anything
// runs at load: negoEnsureStyle and the two redlineLayoutCss callers all run
// when a page is rendered.
//
// WHAT IS STILL LITERAL IN HERE is deliberate and CLAUDE.md's WHERE A COLOUR
// LIVES says which: the --n-* block is the room's own token definitions, and
// --n-paper is the contract sheet, which stays white in every theme.

function negoStyleHtml(){
  return `
<style id="nego-style">
  /* ---- the prototype's own tokens, SCOPED ----
     prototype.html declares these on :root. Here they are declared on the room
     and on the embedded root instead, which is the whole difference between
     adopting a look and imposing one: inside the negotiation everything reads
     exactly as the prototype draws it, and not one rule escapes to the rest of
     HaTi. Prefixed --n-* so a generic name like --line can never be confused
     with a token belonging to the app around it. */
  /* ---- WHY THE TWO FLOATING LAYERS ARE IN THIS SELECTOR ----
     .nego-selmenu and .nego-aipop are appended to document.body, deliberately:
     a popover clipped by the scrolling pane it belongs to is worse than one
     that outlives it. But that puts them OUTSIDE .nego-room and #nego-root,
     where every --n-* below is undefined — so background:var(--n-paper)
     resolved to nothing and the menu rendered with a TRANSPARENT background,
     the clause text showing straight through the words on top of it. That is
     the "washed out, muddy" selection menu, and it was never an alpha value:
     it was a token that did not reach the element using it.

     They are listed here rather than fixed with a hard-coded #fff so the two
     layers keep reading from the same ramp as the room they belong to, and
     they stay inside the component's own namespace — nothing here is declared
     on :root, which would restyle the whole product from inside a component. */
/* .nego-onpaper: Home's Paper drawing this canvas read-only (8 Oct 2026) takes the same tokens */
.nego-room, #nego-root, .nego-selmenu, .nego-aipop, .nego-onpaper{
    --n-slate:#33475c; --n-slate-deep:#26374a; --n-slate-soft:#456a8f;
    --n-badge-bg:var(--color-neutral-100);   /* Ink Wash (9 Oct 2026): the room's greys are the ramp's (one appearance since 20 Oct 2026) */
    --n-ins-bg:#e4f1ea; --n-ins-fg:var(--st-green-fg);
    --n-del-bg:var(--st-ruby-bg); --n-del-fg:var(--st-ruby-fg);
    --n-paper:#ffffff; --n-canvas:var(--color-neutral-100); --n-line:var(--color-neutral-200);
    --n-ink:var(--color-text); --n-ink-soft:var(--color-neutral-500);
    --n-accept:var(--st-green-fg); --n-reject:var(--st-ruby-dot); --n-focus:#456a8f;
    /* Type is the platform's, colour is the room's. The room used to set its
       own three faces, so a contract changed face when you walked into it;
       a clause now reads the same here as on the Doc page and in the PDF. */
    --n-font-ui:var(--font-body);
    --n-font-doc:var(--font-doc);
    --n-font-mono:var(--font-mono);
    /* ---- THE CARDS ARE SQUARE ----
       Asked for, and it holds up: this page stacks a lot of boxes — three
       panes, a paper, a clause block per clause, a card per change — and a
       10px radius on every one of them made a screen of soft-cornered tiles
       where the eye reads the CORNERS before the content. 2px, not 0: a 1px
       border meeting at a true right angle renders a visible dark pip at the
       join on most displays, and one hair of radius takes it off without
       reading as rounded.

       The pills, chips and buttons keep their own radii — a fully round
       Accept button is a button, and squaring it would make it a box. Only
       the CARDS change. --n-r-sm is what the small round things use, so it is
       left alone. */
    /* ---- THIS IS THE PAPER'S TOKEN NOW, AND IT STAYS 0 (26 Aug 2026) ----
     It had four readers and they were two different things: .nego-doc and
     .nego-clause are the CONTRACT, .nego-card and .nego-work are furniture.
     The platform took a 2px corner and the contract did not, so the two
     pieces of furniture were pointed at --radius directly and this token
     kept the document — which is what its name means here now.
     DO NOT POINT IT AT --radius. */
  --n-r-sm:0; --n-r-md:0; --n-r-lg:0;
    --n-shadow-card:0 1px 2px rgba(38,55,74,.06),0 4px 14px rgba(38,55,74,.07);
    --n-shadow-pop:0 8px 30px rgba(38,55,74,.18);
  }
  /* The room joins the theme like every other surface: same private namespace,
     dark values. The topbar slate and the accept/reject hues already read on
     both themes; only paper, canvas, ink and hairlines flip. */
  ${''/* Home's Document draws this paper read-only (.nego-onpaper) and took
         the LIGHT tokens only, so in dark mode its sheet stayed white under
         the dark ink: near-white words on white paper (owner, 11 Oct 2026:
         "Fix dark mode first"). It takes the dark ones too — the same paper
         as Negotiate's, as ONE PAPER EVERYWHERE asks. */}
  .nego-room *, #nego-root *{box-sizing:border-box}
  .nego-room button:focus-visible, #nego-root button:focus-visible,
  .nego-room [tabindex]:focus-visible, #nego-root [tabindex]:focus-visible{
    outline:2px solid var(--n-focus);outline-offset:2px}

  /* ---- the room ----
     A mode, not a panel. It owns the viewport so both documents are read at
     full height, which is the entire reason it exists. */
  .nego-room{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;overflow:hidden;
    background:var(--n-canvas);color:var(--n-ink);
    font-family:var(--n-font-ui);font-size:var(--t-card);line-height:1.55}

  .nego-topbar{background:var(--n-slate);color:#fff;display:flex;align-items:center;gap:var(--s-4);
    padding:0 18px;height:52px;flex:0 0 auto}
  .nego-brand{display:flex;align-items:center;gap:10px;font-weight:var(--w-title);font-size:16px;letter-spacing:.2px;flex:none}
  .nego-brand .mark{width:26px;height:26px;border-radius:var(--radius);
    background:linear-gradient(135deg,#4d6d8f,#33475c 65%);border:1px solid rgba(255,255,255,.25);
    display:grid;place-items:center;font-size:var(--t-meta);font-weight:var(--w-title)}
  .nego-brand small{font-weight:var(--w-body);opacity:.75;font-size:var(--t-meta);margin-left:2px}
  .nego-crumbs{display:flex;align-items:center;gap:var(--s-2);font-size:var(--t-body);color:rgba(255,255,255,.82);min-width:0}
  /* The way out. The prototype's "Doc" breadcrumb chip IS the exit, because it
     already reads as where you came from — a second control saying the same
     thing would be furniture. Esc does it too. */
  .nego-exit{display:inline-flex;align-items:center;gap:6px;flex:none;
    background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.18);color:#fff;
    border-radius:var(--radius);padding:var(--s-1) 11px;font:inherit;font-size:var(--t-meta);font-weight:var(--w-strong);cursor:pointer;
    transition:background var(--dur-1) ease}
  .nego-exit:hover{background:rgba(255,255,255,.26)}
  .nego-crumbs .sep{opacity:.45;flex:none}
  .nego-crumbs .path{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nego-crumbs .draft-chip{flex:none;border:1px solid rgba(255,255,255,.35);border-radius:var(--radius);
    padding:1px var(--s-2);font-size:var(--t-label);letter-spacing:.4px;color:#dfe7ef}
  .nego-top-actions{margin-left:auto;display:flex;align-items:center;gap:var(--s-2);flex:none}
  .nego-tbtn{border-radius:var(--radius);padding:6px 13px;font:inherit;font-size:var(--t-body);font-weight:var(--w-strong);
    border:1px solid transparent;cursor:pointer;transition:filter var(--dur-1) ease,transform var(--dur-1) ease}
  .nego-tbtn:active{transform:translateY(1px)}
  .nego-tbtn.ghost{background:transparent;color:#e6ecf2;border-color:rgba(255,255,255,.28)}
  .nego-tbtn.ghost:hover{background:rgba(255,255,255,.1)}
  .nego-tbtn.acc{background:var(--n-accept);color:#fff}
  .nego-tbtn.rej{background:var(--n-reject);color:#fff}
  .nego-tbtn.acc:hover,.nego-tbtn.rej:hover{filter:brightness(1.08)}
  /* A refused control stays ON THE SCREEN and stays legible. Hiding it until it
     works would leave the reader with no idea the step exists, still less what
     they have to do to reach it; .45 opacity on a dark bar is a control you
     cannot read the label of. It is visibly not-pressable, and the line beside
     it says why. */
  .nego-tbtn:disabled{opacity:1;cursor:not-allowed;filter:none;background:transparent;
    color:rgba(230,236,242,.62);border:1px dashed rgba(255,255,255,.34)}
  .nego-why{flex:0 1 auto;max-width:300px;font-size:var(--t-label);line-height:1.35;color:#c3cfda}
  /* ---- A TOKEN THAT DOES NOT REACH THE ELEMENT USING IT (23 Aug 2026) ----
     The same fault as the selection menu's transparent background, in a
     different room. --n-accept is defined on the nego-room / nego-root /
     nego-selmenu / nego-aipop group, and this readiness notice is ALSO drawn
     inside the counterparty's own alerts panel, which is none of those. There
     it resolved to nothing, so the left accent bar disappeared and the tick
     rendered WHITE ON WHITE: an invisible tick on the one notice that says the
     deal is ready.

     A FALLBACK is exactly what the second argument of var() is for, and adding
     one where there is none is not the thing this file warns against — that
     warning is about REWRITING a fallback that already answers. --st-green-fg
     is what --n-accept itself resolves to, so nothing moves where the token
     does reach. */
  .nego-readysig{display:flex;align-items:flex-start;gap:11px;flex-wrap:wrap;margin:10px 14px 0;
    border:1px solid var(--st-green-line);border-left:4px solid var(--n-accept,var(--st-green-fg));background:var(--st-green-bg);
    border-radius:var(--radius);padding:10px 14px}
  .nego-readysig .tick{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
    background:var(--n-accept,var(--st-green-fg));color:#fff;font-size:var(--t-label);font-weight:var(--w-title)}
  .nego-readysig .body{flex:1;min-width:220px;font-size:var(--t-meta);line-height:1.5;color:var(--st-green-fg)}
  .nego-readysig .row{display:block}
  .nego-readysig .row+.row{margin-top:3px;color:var(--n-ink-soft)}
  .nego-readysig .nego-tbtn{flex:none;align-self:center}
  /* A signal the change set has moved past is not good news, and must not be
     dressed as it. Same box, the colour of an open point. */
  .nego-readysig.stale{border-color:var(--st-amber-line);border-left-color:var(--st-amber-dot);background:var(--st-amber-bg)}
  .nego-readysig.stale .tick{background:var(--st-amber-dot)}
  .nego-readysig.stale .body{color:var(--st-amber-fg)}
  .nego-closed{display:flex;align-items:flex-start;gap:11px;margin:10px 14px 0;border-radius:var(--radius);
    padding:10px 14px;border:1px solid var(--n-line);background:var(--n-badge-bg);
    border-left:4px solid var(--n-slate)}
  .nego-closed[data-state="signed"]{border-color:var(--st-green-line);border-left-color:var(--n-accept);background:var(--st-green-bg)}
  .nego-closed[data-state="declined"]{border-color:var(--st-ruby-line);border-left-color:var(--n-reject);background:var(--st-ruby-bg)}
  .nego-closed .tick{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
    background:var(--n-slate);color:#fff;font-size:var(--t-label);font-weight:var(--w-title)}
  .nego-closed[data-state="signed"] .tick{background:var(--n-accept)}
  .nego-closed[data-state="declined"] .tick{background:var(--n-reject)}
  .nego-closed .body{flex:1;min-width:220px;font-size:var(--t-meta);line-height:1.5;color:var(--n-ink)}
  /* The numbering notice. Inside the document, above the first clause, because
     it is a remark about THIS PAGE's numbering and not about where the deal
     stands — the banner slot above the panes answers that one question and
     stays answering only it. Amber while the draft can still be tidied; slate
     once the contract is executed and the gap is part of the record. */
  .nego-gaps{display:flex;align-items:flex-start;gap:10px;margin:0 0 18px;border-radius:var(--radius);
    padding:10px 13px;border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-left:4px solid var(--st-amber-dot)}
  .nego-gaps[data-locked="1"]{border-color:var(--n-line);background:var(--n-badge-bg);
    border-left-color:var(--n-slate)}
  .nego-gaps .mark{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;
    background:var(--st-amber-dot);color:#fff;font-size:var(--t-label);font-weight:var(--w-title);line-height:1}
  .nego-gaps[data-locked="1"] .mark{background:var(--n-slate)}
  .nego-gaps .body{flex:1;min-width:200px;font-size:var(--t-meta);line-height:1.55;color:var(--n-ink)}
  .nego-gaps .body b{font-weight:var(--w-title)}
  .nego-gaps .why{display:block;margin-top:3px;color:var(--n-ink-soft)}
  /* The one door out of the notice (N2-T5) — drafts only; the executed notice
     never renders it at all. */
  .nego-gaps .renum{display:inline-block;margin-top:7px;font:inherit;font-size:var(--t-label);font-weight:var(--w-title);
    color:var(--st-amber-fg);background:var(--n-paper);border:1px solid var(--st-amber-dot);border-radius:var(--radius);padding:var(--s-1) 10px;cursor:pointer}
  .nego-gaps .renum:hover{background:var(--st-amber-dot);color:#fff}
  /* Their name, in the room, because the room is their page. */
  .nego-who{display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.28);
    border-radius:var(--radius);padding:2px var(--s-1) 2px 9px;background:rgba(255,255,255,.06)}
  .nego-who .lbl{font-size:var(--t-micro);font-weight:var(--w-title);color:#c3cfda}
  .nego-who input{width:150px;border:0;outline:none;background:transparent;color:#fff;
    font:inherit;font-size:var(--t-body);padding:5px 6px}
  .nego-who input::placeholder{color:rgba(230,236,242,.55)}
  .nego-avatar{width:28px;height:28px;border-radius:50%;flex:none;
    background:linear-gradient(135deg,#c98f5f,#8a5a3b);border:2px solid rgba(255,255,255,.5);
    display:grid;place-items:center;font-size:var(--t-label);font-weight:var(--w-title);color:#fff}

  /* ---- the workbench ----
     Two documents and an index, with a draggable divider in each gap. The
     column widths are driven by --nego-f (the baseline's share of the document
     space) and --nego-c (the index), both of which the drag writes and
     localStorage remembers. min-width:0 on the grid matters as much as
     min-height:0: a grid whose columns hold a document will not otherwise
     shrink below its content and pushes the index off the screen. */
  .nego-work{flex:1;min-height:0;min-width:0;display:grid;background:var(--n-canvas);
    --nego-f:.46; --nego-c:335px;
    grid-template-columns:
      calc((100% - var(--nego-c) - 12px) * var(--nego-f)) 6px
      calc((100% - var(--nego-c) - 12px) * (1 - var(--nego-f))) 6px
      var(--nego-c)}
  /* Folded away, the index gives its whole width to the documents. */
  .nego-work.idx-off{grid-template-columns:
    calc((100% - 6px) * var(--nego-f)) 6px calc((100% - 6px) * (1 - var(--nego-f)))}
  .nego-work.idx-off .nego-pane.index,.nego-work.idx-off .nego-rz-b{display:none}

  .nego-rz{position:relative;background:var(--n-line);cursor:col-resize;
    display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none}
  .nego-rz::before{content:"";width:2px;height:60px;border-radius:var(--radius);background:#c4cfdb;transition:background var(--dur-1) ease}
  .nego-rz:hover::before,.nego-rz[data-drag]::before{background:var(--n-slate-soft)}
  .nego-rz[data-drag]{background:#dbe3ec}

  .nego-pane{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--n-canvas)}
  .nego-pane-head{flex:none;display:flex;align-items:center;gap:var(--s-2);padding:10px var(--s-4);
    background:var(--n-paper);border-bottom:1px solid var(--n-line);
    font-size:var(--t-body);font-weight:var(--w-title);color:var(--n-ink)}
  .nego-ver{font-family:var(--n-font-mono);font-size:var(--t-label);font-weight:var(--w-strong);
    background:var(--n-badge-bg);color:var(--n-slate-soft);
    border:1px solid #d6e0ea;border-radius:var(--radius);padding:1px 7px;flex:none}
  .nego-sub{font-weight:var(--w-body);color:var(--n-ink-soft);font-size:var(--t-meta);min-width:0;
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nego-fold{margin-left:auto;flex:none;border:1px solid #d6e0ea;background:var(--n-badge-bg);
    color:var(--n-slate-soft);border-radius:var(--radius);padding:2px var(--s-2);font:inherit;font-size:var(--t-label);
    font-weight:var(--w-title);cursor:pointer}
  .nego-fold:hover{background:#e3eaf2}
  .nego-scroll{flex:1;overflow-y:auto;padding:22px 20px 90px;scroll-behavior:smooth}

  /* ---- the document ----
     Serif, on paper, at the prototype's measure: a contract should read like a
     contract and not like the application around it. */
  .nego-doc{background:var(--n-paper);border:1px solid var(--n-line);border-radius:var(--n-r-md);
    box-shadow:var(--n-shadow-card);padding:34px 38px 44px;max-width:720px;margin:0 auto;
    font-family:var(--n-font-doc);font-size:var(--t-card);line-height:1.72;color:#222a33}
  .nego-doc h1{font-size:var(--t-page);text-align:center;margin:0 0 6px;letter-spacing:.2px;line-height:1.35;
    font-family:var(--n-font-doc);font-weight:var(--w-title)}
  .nego-doc .nego-meta{text-align:center;font-family:var(--n-font-ui);font-size:var(--t-label);
    color:var(--n-ink-soft);margin-bottom:26px;padding-bottom:18px;border-bottom:1px solid var(--n-line)}
  .nego-clause{position:relative;margin-bottom:22px;padding:10px var(--s-3);border-radius:var(--n-r-md);
    transition:background var(--dur-3) ease,box-shadow var(--dur-3) ease}
  .nego-clause h2{font-size:var(--t-card);margin:0 0 5px;font-family:var(--n-font-doc);font-weight:var(--w-title)}
  /* THE LINE BREAKS ARE THE DOCUMENT, and the browser was eating them.

     A clause under negotiation is drawn from richToText's projection, which is
     one line per block — a paragraph, a heading, a numbered party, a WHEREAS
     recital, a list item with its own marker. Those lines are separated by real
     newline characters, and HTML collapses a newline to a space unless it is
     told not to. So the preamble and the recitals — the part of a contract most
     densely made of short lines — arrived as one unbroken run-on blob, and a
     numbered list of parties read as a sentence.

     The projection emits no blank lines (richToText drops empty ones), so
     pre-wrap gives exactly one break where there was one break, and nothing
     doubles up. */
  .nego-clause p{margin:0;white-space:pre-wrap}

  /* ---- THE REDLINE KEEPS THE SHAPE OF THE CLAUSE ----
     Each line of a clause under redline is its own block (js/redline.js,
     redlineOpsBlocksHtml), so pre-wrap is off inside one: the blocks carry the
     breaks now, and leaving it on would double every one of them.

     The hanging indent is the part that makes a numbered sub-clause read as
     one. A negative text-indent against matching padding pulls "7.1" and "(b)"
     out into the gutter and hangs the wrapped wording under the first word
     rather than under the margin, which is how a contract is set on paper. */
  .nego-redline{display:block}
  .nego-redline .rl-line{margin:0 0 7px;white-space:normal}
  .nego-redline .rl-line:last-child{margin-bottom:0}
  .nego-redline .rl-heading{font-weight:var(--w-title);font-size:var(--t-card);margin:var(--s-3) 0 6px;
    font-family:var(--n-font-doc)}
  .nego-redline .rl-heading:first-child{margin-top:0}
  .nego-redline .rl-hang{padding-left:2.6em;text-indent:-2.6em}
  /* ---- THE MARKER IS A GUTTER, NOT A GLYPH (owner-reported 16 Aug 2026, off a
     screenshot: "specifications and provided needs to start at the same line as
     manufacture") ----
     The hang above pulls the first line back 2.6em and indents every wrap by
     the same 2.6em — which aligns the two ONLY if the marker plus its gap is
     exactly 2.6em wide. It never was: "•" is a third of that, so the first
     line's wording started well LEFT of its own wraps and the wraps read as
     over-indented. The marker now occupies the full hanging measure as an
     inline-block, so the wording starts at the tab stop on every line, first
     and wrapped alike — one text column whatever the marker is, which is how a
     contract is set on paper. min-width, not width, so a long citation
     ("12.10.") is never clipped; text-indent:0 because an inline-block is a
     block container and would otherwise inherit the -2.6em and shove its own
     glyph out of its box. */
  .nego-redline .rl-hang .rl-marker{display:inline-block;min-width:2.6em;text-indent:0}
  /* The same ladder in the room's own sheet — one reading, both canvases. */
  /* ---- THE STEPS A LINE CAN SIT AT ----
     ONE vocabulary for one fact, whoever wrote it down: the level class is
     emitted by the Word reader where the FILE stated an indent, and by the
     gutter walk where the MARKER is all there is. Two names for one step is
     how they come to disagree about how wide a step is. */
    .nego-redline .hati-lv-1{margin-left:2.6em}
    .nego-redline .hati-lv-2{margin-left:5.2em}
    .nego-redline .hati-lv-3{margin-left:7.8em}
  /* A label directly above its value — the file said no space after it. */
    .nego-redline .hati-tight{margin-bottom:0}
  /* Where the page ended. A rule and air on screen; a real break in print and
     in anything that paginates. */
    .nego-redline .hati-pb{margin:1.6em 0;border-top:1px solid var(--color-doc-rule,rgba(0,0,0,.14));
    break-before:page;page-break-before:always}
  /* A contents row: the entry at the left, its page number at the right wall. */
    .nego-redline .hati-toc{overflow:hidden}
    .nego-redline .hati-toc-n{float:right;padding-left:1.2em}
  .nego-redline .rl-clause{margin-top:9px}
  /* A line that arrived or went whole is marked in the margin as well as in
     its colour, so the two are still distinguishable in print and to anyone
     who cannot separate the reds from the greens. */
  .nego-redline .rl-line-ins,.nego-redline .rl-line-del{position:relative}
  .nego-redline .rl-line-ins::before{content:"+";position:absolute;left:-1.15em;
    color:var(--n-ins-fg);font-weight:var(--w-title);text-indent:0}
  .nego-redline .rl-line-del::before{content:"−";position:absolute;left:-1.15em;
    color:var(--n-del-fg);font-weight:var(--w-title);text-indent:0}
  /* The gutter number wears the wording's own weight (the owner's list, 27 Sep
     2026): it was bold here and plain on the Negotiate page, so a number HaTi
     pulled into the gutter looked like a heading only in the room. A number the
     file itself set in bold keeps its <b>. */
  .nego-redline .rl-marker{font-weight:inherit}

  /* ---- ins and del are ELEMENTS now ----
     The utility class names travel on them for hosts that have a utility
     framework; these rules are what actually colours them here, so a redline
     stays legible with no framework on the page at all. Scoped to the room
     like every other token in this stylesheet. */
  .nego-room ins.hati-ins,.nego-room ins.nego-ins{
    background:var(--n-ins-bg);color:var(--n-ins-fg);text-decoration:none;
    border-radius:0;padding:0 1px;font-weight:inherit}
  .nego-room del.hati-del,.nego-room del.nego-del{
    background:var(--n-del-bg);color:var(--n-del-fg);text-decoration:line-through;
    border-radius:0;padding:0 1px}

  /* ---- the selection menu ----
     Anchored to the selection rather than to the pointer: a person who selects
     with the keyboard, or drags right-to-left, still gets the menu on the words
     they chose. Fixed positioning because the pane it floats over scrolls.

     ---- WHY 66 AND NOT 60 ----
     Both floating layers are appended to document.body, so their z-index is
     read against the other body-level layers, and there are three of them:
     .nego-room at 60, #ai-scrim at 65 while the room is open, #ai-panel at 70.

     At 60 this menu was TIED with the room and only painted above it because
     _negoKillSelMenu re-appends it last — order-of-DOM luck, not a rule. And
     at 60/61 both layers sat UNDER the scrim, which is rgba(29,45,61,.35) with
     a 2px backdrop blur and pointer-events:auto when open. Opening Jambo
     drawer undocked therefore dimmed and blurred the menu and the proposal
     popover — the washed-out, unclickable state — rather than the page behind
     them. Above the scrim, under the drawer: the menu stays crisp and live,
     and the drawer still wins where the two actually overlap. */
  .nego-selmenu{position:fixed;z-index:66;display:flex;flex-direction:column;gap:1px;
    min-width:236px;padding:5px;border-radius:var(--radius);background:var(--n-paper);
    border:1px solid var(--n-line);box-shadow:0 10px 30px -8px rgba(20,32,48,.35)}
  .nego-selmenu button{display:flex;align-items:center;gap:9px;width:100%;text-align:left;
    font:inherit;font-family:var(--n-font-ui);font-size:var(--t-body);color:var(--n-ink);
    background:none;border:0;border-radius:var(--radius);padding:7px 9px;cursor:pointer}
  .nego-selmenu button:hover,.nego-selmenu button:focus-visible{background:var(--n-badge-bg)}
  ${''/* ---- A HIGHLIGHT RAISES A BAR, NOT A DROPDOWN (Young ruled 15 Sep
         2026: "I am still getting the Hati version and not the artifact
         version") ----
     The artifact's own words: "the bar appears in place with Ask Copilot ·
     Edit with Copilot · Comment. It is a bar, not a dropdown." So the verbs
     sit SIDE BY SIDE, the box shrinks to them, and the head and the quote
     above them are gone (see negoSelBarHtml for why each could go).

     WRITTEN AFTER the column rules it beats, and it beats them by ORDER at
     equal specificity — the standing rule in this file, paid for twice. It is
     scoped to .nego-selbar, which only the verb bar carries, so the REFUSAL
     layer (.nego-selmenu with a sentence in it) keeps the column above and
     stays a paragraph to be read.

     THE BUTTONS ARE THE ARTIFACT'S: 13px, bold, the accent ink, no icon box
     and no full-width row; Copilot's own two wear Copilot's violet through
     .rl-verb-ai, which is the class every other Copilot control in this
     product already answers to. */}
  .nego-selmenu.nego-selbar{flex-direction:row;align-items:center;gap:2px;
    min-width:0;padding:4px}
  .nego-selmenu.nego-selbar button{display:inline-flex;width:auto;text-align:center;
    justify-content:center;gap:var(--btn-gap);white-space:nowrap;min-height:var(--ctl-h);padding:0 var(--pad-ctl-x);
    font-size:var(--t-body);font-weight:var(--w-label);color:var(--accent-ink)}
  ${''/* MEDIUM, NOT BOLD (the Compact ladder, 26 Sep 2026): the bar's verbs are
         buttons and every button label carries the one weight. The 15 Sep
         ruling's colour and order are untouched. */}
  .nego-selmenu.nego-selbar button.rl-verb-ai{color:#6d28d9}
  .nego-selmenu.nego-selbar button:hover,
  .nego-selmenu.nego-selbar button:focus-visible{background:var(--n-badge-bg)}
  .nego-selmenu .nego-selhead{font-size:var(--t-micro);
    color:var(--n-ink-soft);padding:5px 9px var(--s-1)}
  .nego-selmenu .nego-selquote{font-size:var(--t-label);color:var(--n-ink-soft);padding:0 9px 6px;
    max-width:236px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:italic}
  /* The reason a highlight leads nowhere. Wraps, unlike the quote above it —
     this is a sentence to be read, not a label to be recognised. */
  .nego-selmenu .nego-selnote{font-size:var(--t-meta);line-height:1.55;color:var(--n-ink-soft);
    padding:0 9px var(--s-2);max-width:248px}

  /* ---- the AI proposal popover ----
     A proposal, never an edit. Nothing has moved when this is on screen: it
     shows the redline that WOULD be filed, and closing it leaves the document
     exactly as it was. */
  /* 67, one above the selection menu and one above the scrim — see the note on
     .nego-selmenu for why the scrim is the layer that matters here. */
  .nego-aipop{position:fixed;z-index:67;width:min(460px,calc(100vw - 32px));
    border-radius:var(--radius);background:var(--n-paper);border:1px solid var(--n-line);
    box-shadow:0 18px 44px -12px rgba(20,32,48,.42);overflow:hidden}
  .nego-aipop header{display:flex;align-items:center;gap:var(--s-2);padding:11px 14px;
    border-bottom:1px solid var(--n-line);background:var(--n-canvas)}
  .nego-aipop header b{font-family:var(--n-font-ui);font-size:var(--t-body)}
  .nego-aipop .nego-aibody{padding:var(--s-3) 14px;max-height:44vh;overflow-y:auto;
    font-family:var(--n-font-doc);font-size:var(--t-body);line-height:1.65}
  .nego-aipop footer{display:flex;gap:var(--s-2);padding:10px 14px;border-top:1px solid var(--n-line);
    background:var(--n-canvas);flex-wrap:wrap}
  .nego-aipop .nego-aiwait{display:flex;align-items:center;gap:9px;padding:var(--s-4) 14px;
    font-family:var(--n-font-ui);font-size:var(--t-body);color:var(--n-ink-soft)}
  .nego-aipop .nego-aispin{width:14px;height:14px;border-radius:50%;flex:none;
    border:2px solid var(--n-line);border-top-color:var(--n-slate);animation:nego-spin .8s linear infinite}
  @keyframes nego-spin{to{transform:rotate(360deg)}}
  .nego-aipop .nego-aierr{padding:14px;font-family:var(--n-font-ui);font-size:var(--t-body);
    line-height:1.6;color:var(--st-ruby-fg)}

  /* ---- a thread singled out by its badge ---- */
  .nego-card.is-linked{box-shadow:0 0 0 3px rgba(184,134,43,.35);border-color:var(--st-amber-dot)}
  .nego-filterbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;
    font-family:var(--n-font-ui);font-size:var(--t-meta);padding:7px 11px;border-radius:var(--radius);
    background:var(--st-amber-bg);border:1px solid var(--st-amber-line);color:var(--st-amber-fg);margin-bottom:9px}
  .nego-filterbar button{font:inherit;font-size:var(--t-label);font-weight:var(--w-strong);cursor:pointer;
    border:1px solid var(--st-amber-line);background:var(--n-paper);color:var(--st-amber-fg);border-radius:var(--radius);padding:3px 9px}

  /* ---- visibility on a comment ---- */
  .nego-vis{display:inline-flex;align-items:center;gap:var(--s-1);font-family:var(--n-font-ui);
    font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.04em;border-radius:var(--radius);padding:2px var(--s-2);white-space:nowrap}
  .nego-vis-int{background:#f4ecd8;color:var(--st-amber-fg);border:1px solid rgba(138,106,42,.3)}
  .nego-vis-sh{background:#e8f0f8;color:#2c455d;border:1px solid #b5d9fd}
  .nego-msg.is-internal{background:#fdfaf1;border-left:3px solid var(--st-amber-dot);padding-left:9px}
  .nego-visswitch{display:inline-flex;border:1px solid var(--n-line);border-radius:var(--radius);overflow:hidden}
  .nego-visswitch button{font:inherit;font-family:var(--n-font-ui);font-size:var(--t-label);font-weight:var(--w-strong);
    cursor:pointer;border:0;background:var(--n-paper);color:var(--n-ink-soft);padding:var(--s-1) 9px}
  .nego-visswitch button + button{border-left:1px solid var(--n-line)}
  .nego-visswitch button[aria-pressed="true"].v-int{background:#f4ecd8;color:var(--st-amber-fg)}
  .nego-visswitch button[aria-pressed="true"].v-sh{background:var(--n-slate);color:#fff}
  /* The creams and powder blues above are light-paper tints; on dark paper the
     same chips drop to translucent washes of their own hue, the way the
     redline page's badges do. */

  /* ---- which mode the room is in ---- */
  .nego-mode{display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex:none;
    font-family:var(--n-font-ui);font-size:var(--t-meta);padding:var(--s-2) 13px;border-radius:var(--radius);
    border:1px solid var(--n-line);background:var(--n-paper)}
  .nego-mode.is-sandbox{border-left:4px solid var(--st-amber-dot);background:color-mix(in srgb,var(--st-amber-dot) 6%,var(--n-paper));color:var(--st-amber-fg)}
  .nego-mode.is-published{border-left:4px solid var(--n-slate);background:#f5f8fb;color:var(--n-ink)}
  .nego-mode b{font-size:var(--t-meta)}
  /* ---- a clause with nothing proposed against it reads as the DOCUMENT ----
     Not as a text projection of it. The projection exists to be diffed; it is
     the substance the fingerprints bind and it is right for a clause under
     redline. It is not right for the other twenty clauses on the page, where
     it flattens a numbered sub-list into "1. … 2. …" run together and drops
     every piece of emphasis the drafter put there on purpose.

     Real markup carries its own structure, so pre-wrap is turned back OFF
     inside it: the source HTML's own indentation between tags is not content
     and must not print.

     ---- AND THE EDITOR IS THE SAME DOCUMENT ----
     Every rule below names .nego-editing beside .nego-body, because Direct Edit
     REPLACES the body with the editor (see wireNegotiationTab) and the two used
     to be styled as though they were different kinds of thing. They are not:
     the editor holds the same clause, in the same markup, and a writer has to
     be able to see what they are changing.

     Written out longhand rather than folded into :is(.nego-body,.nego-editing).
     f36 walks this sheet selector by selector and requires every one to be
     namespaced to the component; it splits on commas, so a comma INSIDE :is()
     hands it fragments like "h2" that belong to no component. The guard is
     right and the shorthand is what has to give.

     What the divergence actually cost, measured in Chromium on one clause (the
     numbers are check 12b in test/chromium/redline-verify.js): a paragraph fell
     back to the pre-wrap above, so every newline in the stored HTML printed as
     a hard break; a table dropped from the card's full width to 126px of 648;
     a pre-formatted party block lost its overflow-x and hung outside the card;
     and the 9px between blocks went to nothing. A preamble — many paragraphs,
     a party table, a signature block — collapsed into the wall of clipped lines
     this comment exists to stop coming back. */
  .nego-clause .nego-body>*,.nego-clause .nego-editing>*{margin:0 0 9px}
  .nego-clause .nego-body>*:last-child,.nego-clause .nego-editing>*:last-child{margin-bottom:0}
  .nego-clause .nego-body p,.nego-clause .nego-body li,
  .nego-clause .nego-editing p,.nego-clause .nego-editing li{white-space:normal}
  .nego-clause .nego-body ol,.nego-clause .nego-body ul,
  .nego-clause .nego-editing ol,.nego-clause .nego-editing ul{margin:7px 0 9px;padding-left:26px}
  .nego-clause .nego-body li,.nego-clause .nego-editing li{margin:0 0 5px}
  .nego-clause .nego-body li:last-child,.nego-clause .nego-editing li:last-child{margin-bottom:0}
  .nego-clause .nego-body ol ol,.nego-clause .nego-body ul ul,
  .nego-clause .nego-body ol ul,.nego-clause .nego-body ul ol,
  .nego-clause .nego-editing ol ol,.nego-clause .nego-editing ul ul,
  .nego-clause .nego-editing ol ul,.nego-clause .nego-editing ul ol{margin:5px 0 0}
  .nego-clause .nego-body strong,.nego-clause .nego-body b,
  .nego-clause .nego-editing strong,.nego-clause .nego-editing b{font-weight:var(--w-title)}
  .nego-clause .nego-body em,.nego-clause .nego-body i,
  .nego-clause .nego-editing em,.nego-clause .nego-editing i{font-style:italic}
  .nego-clause .nego-body u,.nego-clause .nego-editing u{text-decoration:underline}
  .nego-clause .nego-body h1,.nego-clause .nego-body h2,.nego-clause .nego-body h3,
  .nego-clause .nego-body h4,.nego-clause .nego-body h5,.nego-clause .nego-body h6,
  .nego-clause .nego-editing h1,.nego-clause .nego-editing h2,.nego-clause .nego-editing h3,
  .nego-clause .nego-editing h4,.nego-clause .nego-editing h5,.nego-clause .nego-editing h6{
    font-family:var(--n-font-doc);font-size:var(--t-card);font-weight:var(--w-title);margin:var(--s-3) 0 5px}
  .nego-clause .nego-body table,.nego-clause .nego-editing table{
    border-collapse:collapse;width:100%;margin:9px 0;font-size:var(--t-body)}
  .nego-clause .nego-body td,.nego-clause .nego-body th,
  .nego-clause .nego-editing td,.nego-clause .nego-editing th{
    border:1px solid var(--n-line);padding:5px var(--s-2);text-align:left;vertical-align:top}
  .nego-clause .nego-body th,
  .nego-clause .nego-editing th{font-weight:var(--w-title);background:var(--n-badge-bg)}
  .nego-clause .nego-body pre,.nego-clause .nego-editing pre{white-space:pre;overflow-x:auto;
    font-family:var(--n-font-mono);font-size:var(--t-meta);line-height:1.5}
  .nego-clause .nego-body blockquote,
  .nego-clause .nego-editing blockquote{margin:var(--s-2) 0 var(--s-2) 18px;padding-left:var(--s-3);
    border-left:2px solid var(--n-line);color:var(--n-ink-soft)}
  /* ---- AND THE SAME DRESS IN THE EDITOR'S OTHER HOME (16 Aug 2026) ----
     Every twin above is scoped to .nego-clause — the editor's home when f898
     built them. Since the clause tool row retired, the editor OPENS in the
     clause panel (.rl-cp-src, over "As it stands"), and without these the
     fault came straight back through the new door: a table typed into the
     panel's editor shrank to its content and a preformatted block hung
     outside the box. Same values; fallbacks on the vars because the
     counterparty's mount can sit outside the #nego-root scope that defines
     them. */
  .rl-cp-src .nego-editing>*{margin:0 0 9px}
  .rl-cp-src .nego-editing>*:last-child{margin-bottom:0}
  .rl-cp-src .nego-editing p,.rl-cp-src .nego-editing li{white-space:normal}
  .rl-cp-src .nego-editing ol,.rl-cp-src .nego-editing ul{margin:7px 0 9px;padding-left:26px}
  .rl-cp-src .nego-editing li{margin:0 0 5px}
  .rl-cp-src .nego-editing li:last-child{margin-bottom:0}
  .rl-cp-src .nego-editing strong,.rl-cp-src .nego-editing b{font-weight:var(--w-title)}
  .rl-cp-src .nego-editing em,.rl-cp-src .nego-editing i{font-style:italic}
  .rl-cp-src .nego-editing u{text-decoration:underline}
  .rl-cp-src .nego-editing h1,.rl-cp-src .nego-editing h2,.rl-cp-src .nego-editing h3,
  .rl-cp-src .nego-editing h4,.rl-cp-src .nego-editing h5,.rl-cp-src .nego-editing h6{
    font-family:var(--n-font-doc,serif);font-size:var(--t-card);font-weight:var(--w-title);margin:10px 0 5px}
  .rl-cp-src .nego-editing table{border-collapse:collapse;width:100%;margin:9px 0;font-size:var(--t-meta)}
  .rl-cp-src .nego-editing td,.rl-cp-src .nego-editing th{
    border:1px solid var(--n-line,#e2e8f0);padding:5px var(--s-2);text-align:left;vertical-align:top}
  .rl-cp-src .nego-editing th{font-weight:var(--w-title);background:var(--n-badge-bg,#f1f5f9)}
  .rl-cp-src .nego-editing pre{white-space:pre;overflow-x:auto;
    font-family:var(--n-font-mono,monospace);font-size:var(--t-meta);line-height:1.5}
  .rl-cp-src .nego-editing blockquote{margin:var(--s-2) 0 var(--s-2) 18px;padding-left:var(--s-3);
    border-left:2px solid var(--n-line,#e2e8f0);color:var(--n-ink-soft,#475569)}
  .nego-clause.is-active{background:#f3f7fb;box-shadow:0 0 0 2px var(--n-slate-soft)}
  .nego-clause.flash{animation:negoFlash 1.4s ease 1}
  @keyframes negoFlash{
    0%{box-shadow:0 0 0 2px var(--n-slate-soft),0 0 0 8px rgba(69,106,143,.18)}
    100%{box-shadow:0 0 0 2px var(--n-slate-soft),0 0 0 0 rgba(69,106,143,0)}
  }

  /* Redline runs, at the prototype's values. */
  .nego-del{background:var(--n-del-bg);color:var(--n-del-fg);text-decoration:line-through;
    text-decoration-color:var(--n-del-fg);text-decoration-thickness:1.5px;border-radius:0;padding:0 3px}
  /* ---- AN INSERTION IS GREEN AND NOTHING ELSE ----
     (owner-reported twice: 16 Aug 2026, "the green additions to the contract
     should just be green, not bold and not underlined", and again after the
     first pass scoped the change to the clause panel and left the paper on the
     tracked-changes convention. The paper was the half being pointed at. So the
     rule moves to the BASE, where it reaches the sheet, the room, the contract
     tab, the panel and the counterparty's copy at once — and the panel's own
     override goes, because two rules for one fact is how they come to differ.)

     The DELETION keeps its strike, and that is not an inconsistency: a struck
     phrase has to read as struck or it reads as ordinary wording, which is the
     one thing a redline may not do. Colour alone can say "added"; nothing but
     the strike can say "taken out". */
  .nego-ins{background:var(--n-ins-bg);color:var(--n-ins-fg);
    border-radius:0;padding:0 3px;text-decoration:none}
  .nego-resolved{background:var(--n-ins-bg);border-radius:0;padding:0 3px;transition:background 1.2s ease}
  .nego-resolved.nego-faded{background:transparent}

  /* The working pane keeps a GUTTER, because a margin-anchored badge needs
     somewhere to be. Without it the badge lands outside the pane's content box
     and the pane's overflow clips it — "#CHG-012" arrives as "G-012". */
  .nego-pane.working .nego-doc{padding-left:100px}
  /* The clause's own number, in the margin of the other document renderer —
     sheet furniture, so it follows the sheet's type like the tag and the chip.
     Only the TYPE scales: the badge hangs off the clause's left edge and its
     position is the margin's, not the words'. */
  .nego-badge{position:absolute;right:calc(100% + 6px);top:10px;
    font-family:var(--n-font-mono);font-size:calc(10px * var(--doc-scale,1));font-weight:var(--w-title);letter-spacing:.2px;
    background:var(--n-badge-bg);color:var(--n-slate-soft);
    border:1.5px solid var(--n-slate-soft);border-radius:var(--radius);
    padding:calc(2px * var(--doc-scale,1)) calc(8px * var(--doc-scale,1));
    white-space:nowrap;user-select:none;cursor:pointer;
    transition:transform var(--dur-1) ease,box-shadow var(--dur-1) ease,background var(--dur-2) ease,color var(--dur-2) ease,border-color var(--dur-2) ease}
  .nego-badge:hover{transform:scale(1.06);box-shadow:var(--n-shadow-card)}
  .nego-badge.is-active{background:var(--n-slate);border-color:var(--n-slate);color:#fff}
  .nego-badge.is-accepted{background:var(--n-ins-bg);border-color:var(--n-ins-fg);color:var(--n-ins-fg)}
  .nego-badge.is-rejected{background:var(--n-del-bg);border-color:var(--n-del-fg);color:var(--n-del-fg)}
  /* THE SAME TREATMENT AS .rl-asktag, AND FOR THE SAME REPORT. This chip is the
     OTHER document renderer's version of the marker on a clause (negoDocHtml —
     the duplication this rulebook opens by warning about), plus the
     formatting-only chip on the redline sheet itself. It is drawn inside the
     document on every screen that draws one, so it follows the document's type.
     --doc-scale is 1 wherever nothing sets it, which is every surface without a
     stepper — a print, an export, a card. */
  .nego-note{display:inline-block;font-family:var(--n-font-ui);font-size:calc(11px * var(--doc-scale,1));
    font-weight:var(--w-title);border-radius:var(--radius);
    padding:calc(1px * var(--doc-scale,1)) calc(7px * var(--doc-scale,1));
    margin-left:var(--s-2);vertical-align:1px;letter-spacing:.3px}
  .nego-note.ok{background:var(--n-ins-bg);color:var(--n-ins-fg)}
  .nego-note.no{background:var(--n-del-bg);color:var(--n-del-fg)}
  /* A formatting-only ask has no strike/insert marks to wear, so the chip is
     the whole signal — slate, not red or green, because it is information
     rather than a verdict. */
  .nego-note.fmt{background:var(--n-badge-bg);color:var(--n-slate-soft);border:1px solid var(--n-slate-soft)}
  /* The refusal that stays after formatting-only edits became fileable: a save
     where truly nothing changed. Inline beside the button that was pressed —
     a corner toast made the button read as dead. */
  .nego-edit-bar .nego-nofile{font-family:var(--n-font-ui);font-size:calc(12px * var(--doc-scale,1));font-weight:var(--w-strong);
    color:var(--n-del-fg);align-self:center;margin-left:calc(6px * var(--doc-scale,1))}

  /* ---- the change index ---- */
  .nego-pane.index{background:var(--color-neutral-100)}
  .nego-index-head{flex:none;padding:var(--s-3) var(--s-4) 10px;background:var(--n-paper);border-bottom:1px solid var(--n-line)}
  .nego-count{font-family:var(--n-font-mono);font-size:var(--t-label);font-weight:var(--w-title);
    background:var(--n-slate);color:#fff;border-radius:var(--radius);padding:1px var(--s-2)}
  .nego-track{height:5px;background:#e6ebf1;border-radius:var(--radius);overflow:hidden;margin-bottom:7px}
  .nego-fill{height:100%;border-radius:var(--radius);
    background:linear-gradient(90deg,var(--n-slate-soft),var(--n-accept));transition:width .4s ease}
  .nego-index-scroll{flex:1;overflow-y:auto;padding:var(--s-3) var(--s-3) 90px}
  ${''/* ---- THE CARDS SCROLL INSIDE THEMSELVES, AND NOWHERE ELSE (owner-asked
         26 Aug 2026: "the entire page should not expand and collapse based on
         the scrolling in the cards section. It should only happen in the
         contracts section") ----
         The column has always had its own scroller, and that was never the
         complaint: what a browser does at the END of an inner scroller is
         CHAIN the rest of the gesture to whatever scroller is behind it, so
         reaching the bottom of the cards carried on scrolling the page — and
         the page moving is what makes this room's header come and go.
         overscroll-behavior:contain stops the gesture at this box's own edge.
         SCOPED TO THE CARDS AND NOTHING ELSE, which is what the owner asked
         for in so many words: the contract pane is untouched, so scrolling
         over the paper still moves the page exactly as it did. */}
  .redline-page .rl-side .nego-index-scroll{overscroll-behavior:contain}
  .nego-card{background:var(--n-paper);border:1px solid var(--n-line);border-radius:var(--radius);
    box-shadow:var(--n-shadow-card);padding:var(--s-3) 13px;margin-bottom:11px;cursor:pointer;
    transition:box-shadow var(--dur-2) ease,border-color var(--dur-2) ease,transform var(--dur-2) ease}
  .nego-card:hover{border-color:#c9d5e1}
  .nego-card.is-active{border-color:var(--n-slate-soft);
    box-shadow:0 0 0 2px rgba(69,106,143,.25),var(--n-shadow-pop);transform:translateY(-1px)}
  .nego-id{font-family:var(--n-font-mono);font-size:var(--t-label);font-weight:var(--w-title);
    background:var(--n-badge-bg);color:var(--n-slate-soft);border:1.5px solid var(--n-slate-soft);
    border-radius:var(--radius);padding:1px var(--s-2)}
  /* The clause tools. They were in the margin, revealed on hover — which put
     them outside the pane, so the pane clipped them, and made them invisible
     until you happened to point at the right paragraph. They are now the ONLY
     way to propose anything (the whole-document editor is gone), so hiding
     them hid the feature.

     Inside the clause block, top right, always drawn, in the room's own slate.
     Nothing can clip them because nothing extends past the clause any more. */
  /* Their own row, right-aligned, above the heading — NOT floated over it.
     Absolute positioning meant reserving horizontal space in the heading, and a
     463px text column minus 210px of reserved space wrapped "Clause 1 · Scope
     of Services" onto two lines in BOTH panes, including the one that has no
     tools at all. A row costs a little height and collides with nothing. */
  .nego-tools{display:flex;justify-content:flex-end;align-items:center;gap:6px;
    margin-bottom:7px;flex-wrap:wrap}
  /* The status pill lives in this row now, immediately before the verbs. Its
     own margin was written for sitting inside a heading; in a flex row the gap
     is the spacing and the margin would double it. */
  .nego-tools .nego-note{margin-left:0;vertical-align:baseline}
  .nego-tool{font-size:var(--t-label);font-weight:var(--w-title);border:1px solid var(--n-slate);
    background:var(--n-slate);color:#fff;border-radius:var(--radius);padding:3px 9px;white-space:nowrap;
    cursor:pointer;font-family:inherit;letter-spacing:.01em;
    box-shadow:0 1px 2px rgba(38,55,74,.18);transition:filter var(--dur-1) ease}
  .nego-tool:hover,.nego-tool:focus-visible{filter:brightness(1.18)}
  .nego-tool.danger{background:var(--n-del-fg);border-color:var(--n-del-fg)}

  .nego-editing{outline:2px solid var(--n-focus);outline-offset:2px;background:var(--n-paper)}
  .nego-editing:focus{outline:2px solid var(--n-focus)}
  /* The formatting bar over the open editor. Each command is a real chip —
     white face, visible border, a touch of shadow — the same clothing the
     type stepper wears, so it reads as buttons at a glance without adding a
     single colour. Gone with the editor when it closes. */
  /* Every var carries a fallback: the counterparty portal mounts this same
     editor OUTSIDE the #nego-root scope that defines the --n-* ramp, and a
     border whose color resolves to nothing is a toolbar that vanishes on
     exactly the page the customer sees. One look, both chairs. */
  /* ---- THE EDITOR IS FURNITURE ON THE CLAUSE, SO IT FOLLOWS THE CLAUSE ----
     Reported 15 Aug 2026 off a screenshot: the wording inside the editor
     scaled with the type stepper and everything AROUND it did not, so at the
     floor of 8px the Save button and the format chips were larger than the
     sentence they were editing — the same fault, and the same fix, as the ask
     tag and the clause tools before them (the tool row itself has since been
     retired — 16 Aug 2026, all edits through the clause panel — but the
     scaling rule it taught stands). --doc-scale is 1 on every surface
     that sets no preference (the two-pane view scales WIDTH, not type), so
     nothing but the redline page moves. POSITIONING stays in bare pixels:
     scaling one offset without its partner walks a pair apart. */
  .nego-fmt-bar{display:flex;gap:calc(4px * var(--doc-scale,1));
    margin:0 0 calc(6px * var(--doc-scale,1));padding:calc(4px * var(--doc-scale,1));width:max-content;
    background:var(--n-well,#f1f5f9);border:1px solid var(--n-line,#e2e8f0);border-radius:var(--radius)}
  .nego-fmt-bar button{width:calc(28px * var(--doc-scale,1));height:calc(28px * var(--doc-scale,1));
    display:inline-grid;place-items:center;
    background:var(--n-paper,#fff);border:1px solid var(--n-line,#e2e8f0);border-radius:var(--radius);
    font-family:inherit;font-size:calc(13px * var(--doc-scale,1));color:var(--n-ink,#1e293b);cursor:pointer;
    box-shadow:0 1px 2px rgba(15,23,42,.08);transition:background var(--dur-1),border-color var(--dur-1)}
  .nego-fmt-bar button:hover{border-color:var(--n-ink-soft,#94a3b8);background:var(--n-well,#f8fafc)}
  .nego-fmt-bar button:active{box-shadow:none;transform:translateY(.5px)}
  /* ---- WHY THE CHANGE, ASKED WHERE THE CHANGE IS MADE ----
     The field, the storage and the display all existed already: a change
     carries a note, the card renders it under "Why they asked", and the old
     portal editor asked for one. The editor both seats actually use never did,
     so every change arrived as bare wording and the owner had to go and ask.

     WIDTH IS THE THING TO BE CAREFUL ABOUT. A textarea does not shrink to fit
     — left alone it takes its size from its cols attribute and can push its container
     wider, which is how this shaded box lost its width once before. Three
     declarations prevent that and none of them are optional: box-sizing so the
     padding is counted inside, width:100% so it tracks the clause rather than
     its own content, and max-width:100% so it can never exceed it.

     Long reasoning wraps rather than scrolling sideways: a textarea soft-wraps
     on its own, and overflow-wrap:anywhere handles the case it will not break
     by itself — a pasted reference or URL with no spaces in it. */
  /* ---- THE CARD ARRIVES SMALL, WHATEVER THE REASON'S LENGTH ----
     Agreed and then not built: the card was to show at most two lines of the
     reason, with Show more unfolding the rest, so one long note cannot push
     three cards below the fold. The mockup had it; the product did not. The
     button is added by negoWireWhyClamp ONLY when the text actually overflows
     — measured, not guessed from characters, because two lines of a narrow
     column is a different count every time the panel is resized. */
  .nego-why-clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;
    overflow:hidden;overflow-wrap:anywhere}
  .nego-why-clamp.open{display:block;-webkit-line-clamp:unset;line-clamp:unset;overflow:visible}
  .nego-why-more{display:block;margin-top:3px;border:0;background:none;padding:0;cursor:pointer;
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);color:var(--color-accent-700,#0f766e)}
  .nego-why-more:focus-visible{outline:2px solid var(--color-accent,#0d9488);outline-offset:2px;border-radius:var(--radius)}
  .nego-reason{display:block;margin-top:calc(8px * var(--doc-scale,1))}
  .nego-reason.hidden,.nego-fmt-bar.hidden{display:none}
  /* Step two: the wording is still there and still exactly where it was, but it
     is being read rather than typed in — so it loses the caret ring and stops
     looking like an open field. */
  .nego-editing.is-review{outline:1px solid var(--n-line);background:var(--n-well,#f8fafc);
    cursor:default}
  .nego-reason>span{display:block;font-size:calc(10px * var(--doc-scale,1));font-weight:var(--w-title);letter-spacing:.04em;
    color:var(--n-ink-soft);margin-bottom:calc(3px * var(--doc-scale,1))}
  .nego-reason textarea{display:block;box-sizing:border-box;width:100%;max-width:100%;
    min-height:calc(52px * var(--doc-scale,1));resize:vertical;border:1px solid var(--n-line);border-radius:var(--radius);
    padding:calc(7px * var(--doc-scale,1)) calc(9px * var(--doc-scale,1));
    font:inherit;font-size:calc(12px * var(--doc-scale,1));line-height:1.6;
    background:var(--n-paper);color:var(--n-ink);outline:none;
    white-space:pre-wrap;overflow-wrap:anywhere}
  .nego-reason textarea:focus{border-color:var(--n-focus)}
  .nego-edit-bar{display:flex;gap:calc(6px * var(--doc-scale,1));margin-top:calc(6px * var(--doc-scale,1))}
  .nego-edit-bar button{font-size:calc(11px * var(--doc-scale,1));font-weight:var(--w-title);border-radius:var(--radius);
    padding:calc(4px * var(--doc-scale,1)) calc(10px * var(--doc-scale,1));
    border:1.5px solid transparent;font-family:inherit;cursor:pointer}
  .nego-edit-bar .b-save{background:var(--n-accept);color:#fff}
  .nego-edit-bar .b-cancel{background:var(--n-paper);border-color:var(--n-line);color:var(--n-ink-soft)}
  /* The room sits above the application shell, and the shell is where HaTi's
     Jambo panel lives — which is why Ask Jambo could not simply open it.
     Raising the real panel over the room is the whole fix: it stays the app's
     own panel, with its own markup, styles and behaviour, so it looks and works
     in here exactly as it does everywhere else. A lookalike built for this one
     screen would have been a second thing to keep in step. */
  body.nego-room-open #ai-scrim{z-index:65}
  body.nego-room-open #ai-panel{z-index:70}
  .nego-vsel{font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);color:var(--n-ink);background:var(--n-paper);
    border:1px solid var(--n-line);border-radius:var(--radius);padding:var(--s-1) var(--s-2);max-width:min(60%,320px);cursor:pointer}
  .nego-vsel:hover{border-color:var(--n-slate-soft)}
  .nego-cmp-bar{flex:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 14px;
    border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-left:4px solid var(--st-amber-dot);border-radius:var(--radius);padding:9px 13px}
  .nego-cmp-tag{flex:none;font-size:var(--t-micro);font-weight:var(--w-title);
    background:var(--st-amber-dot);color:#fff;border-radius:var(--radius);padding:2px 7px}
  .nego-cmp-txt{flex:1;min-width:220px;font-size:var(--t-meta);line-height:1.5;color:var(--st-amber-fg)}
  /* Clean read is a HYPOTHETICAL, not history — so it is the room's own slate
     rather than the amber of "you are looking at an old version". Same shape,
     because it is the same kind of thing: a mode, with its way out in it. */
  .nego-cmp-bar.clean{border-color:#c9d5e1;background:var(--n-badge-bg);border-left-color:var(--n-slate)}
  .nego-cmp-bar.clean .nego-cmp-tag{background:var(--n-slate)}
  .nego-cmp-bar.clean .nego-cmp-txt{color:var(--n-ink)}
  .nego-cmp-bar.clean .nego-cmp-exit{border-color:var(--n-slate);background:var(--n-slate)}
  /* The toggle itself, at the end of the working pane's header row. */
  .nego-clean-btn{margin-left:auto;flex:none;border:1px solid var(--n-slate);background:var(--n-paper);
    color:var(--n-slate);border-radius:var(--radius);padding:3px 10px;font:inherit;font-size:var(--t-label);font-weight:var(--w-title);
    white-space:nowrap;cursor:pointer;transition:background var(--dur-1) ease,color var(--dur-1) ease}
  .nego-clean-btn:hover{background:var(--n-badge-bg)}
  .nego-clean-btn[aria-pressed="true"]{background:var(--n-slate);color:#fff}
  /* On an amber banner a ghost button is white-on-cream and unreadable — the
     way out of a mode has to be the most legible thing in it. */
  .nego-cmp-exit{flex:none;border:1px solid var(--st-amber-fg);background:var(--st-amber-fg);color:#fff;border-radius:var(--radius);
    padding:6px 13px;font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);cursor:pointer}
  .nego-cmp-exit:hover{filter:brightness(1.15)}
  .nego-st{margin-left:auto;font-size:var(--t-micro);font-weight:var(--w-title);letter-spacing:.4px;
    border-radius:var(--radius);padding:2px 7px}
  .nego-st.pending{background:#fdf3e3;color:#9a6a1f}
  .nego-st.accepted{background:var(--n-ins-bg);color:var(--n-ins-fg)}
  .nego-st.rejected{background:var(--n-del-bg);color:var(--n-del-fg)}
  .nego-st.verified{background:var(--n-badge-bg);color:var(--n-slate-soft)}
  /* A withdrawn ask sits NEXT TO its status, not instead of it. "rejected ·
     withdrawn" is the whole story: they asked, we said no, they let it go.
     Replacing the status would erase the refusal from the face of the card. */
  .nego-st.withdrawn{margin-left:0;background:var(--n-badge-bg);color:var(--n-slate);border:1px solid #dde5ee}
  .nego-st.sent{margin-left:0;background:var(--n-ins-bg);color:var(--n-ins-fg);border:1px solid var(--st-green-line)}
  /* ---- answered here, and nowhere else yet ----
     Amber, the colour this product already uses for something still open, and
     deliberately louder than the status beside it: the green "accepted" is the
     half of this state a reader already believes. */
  .nego-st.unsent{margin-left:0;background:var(--st-amber-bg);color:var(--st-amber-fg);border:1px solid var(--st-amber-line)}
  /* And on the card itself, so a held answer is one glance rather than one
     read — an index of five cards shows at once which of them have gone. */
  .nego-card.is-held{border-color:var(--st-amber-line);border-left:3px solid var(--st-amber-dot);background:color-mix(in srgb,var(--st-amber-dot) 6%,var(--n-paper))}
  .nego-card.is-held .nego-hold{display:flex}
  .nego-hold{display:none;align-items:flex-start;gap:6px;margin-top:9px;
    border-top:1px dashed var(--st-amber-line);padding-top:var(--s-2);font-size:var(--t-label);line-height:1.45;color:var(--st-amber-fg)}
  .nego-hold b{font-weight:var(--w-title)}
  /* ---- whose ask is this ----
     THE EDGE IS THE ONLY THING THAT CHANGES, and only on your own asks. Cards
     already carry colour for STATE — green accepted, red refused, amber not
     sent — so a second colour system laid over the same surfaces is how a
     screen stops being readable. One edge, one group, one meaning.

     It cannot collide with the amber edge either: "not sent yet" only ever
     lands on a decision made about the OTHER side's ask, because nobody
     decides their own. So no card is ever both. */
  /* ---- THE TWO BUTTONS THAT MOVE THE DEAL ----
     "Send to <them>" hands the turn over; "Send to Docs tab for signature"
     closes the round. Everything else in this room edits, reads or decides
     within it — these two are the only controls that move the negotiation to
     its next state, and they were rendered at the same weight as a ghost
     button beside them.

     Bigger, filled, and given a shadow so they sit ABOVE the surface rather
     than in it. This is the one place on the screen where being loud is
     correct: a reader who cannot find how to send has a contract that goes
     nowhere. */
  .nego-go{font-size:var(--t-body);font-weight:var(--w-strong);letter-spacing:.01em;padding:9px 20px;
    border-radius:var(--radius);box-shadow:0 1px 2px rgba(20,42,74,.18),0 2px 8px rgba(20,42,74,.14);
    transition:transform var(--dur-1) ease,box-shadow var(--dur-1) ease}
  .nego-go:hover{box-shadow:0 2px 4px rgba(20,42,74,.2),0 4px 14px rgba(20,42,74,.2)}
  .nego-go:active{transform:translateY(1px)}
  /* WHOSE ASK THIS IS, readable without reading. It pairs with the "Your ask"
     chip and explains why the card has no Accept on it — nobody rules on their
     own proposal. At 3px it was competing with the 1px border it sits inside
     and had to be looked for; the padding absorbs the extra so nothing shifts. */
  .nego-card.is-mine{border-left:5px solid var(--n-mine,#1f3f6e);padding-left:11px}
  .nego-whose{margin-left:0;font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.04em;
    border-radius:var(--radius);padding:2px var(--s-2);white-space:nowrap;max-width:170px;
    overflow:hidden;text-overflow:ellipsis;
    background:var(--n-badge-bg);color:var(--n-slate);border:1px solid #dde5ee}
  .nego-whose.mine{background:#eaf0f8;color:var(--n-mine,#1f3f6e);border-color:#b9cbe4}
  /* ---- the rounds that are over ----
     Set apart from the round in flight without being hidden: a quieter card on
     a tinted ground, folded away behind its own heading. It must never be
     mistaken for something awaiting a decision, and it must never look like
     something that has been thrown away. */
  /* ONE COLOUR MEANS ONE THING. Dark red is "this round is closed" — on the
     rows of the version selector and on the history below it, so a reader who
     learns it in one place has learned it in the other. It is deliberately not
     the red this screen already uses for a REFUSED change (--n-reject): a
     closed round is finished, not rejected, and two reds a shade apart saying
     two different things would be worse than no colour at all. */
  .nego-history{margin-top:18px;border-top:1px solid var(--n-line);padding-top:var(--s-3)}
  .nego-history-head{font-size:var(--t-micro);font-weight:var(--w-title);
    color:var(--n-closed,#8c2f28);margin:0 2px var(--s-2)}
  .nego-round{margin-bottom:var(--s-2);border:1px solid var(--n-line);border-radius:var(--radius);
    background:var(--n-badge-bg);overflow:hidden}
  .nego-round-tog{display:flex;align-items:center;gap:var(--s-2);width:100%;text-align:left;cursor:pointer;
    background:none;border:0;padding:9px 11px;font:inherit;color:var(--n-closed,#8c2f28)}
  .nego-round-tog:hover{background:rgba(0,0,0,.03)}
  .nego-round-caret{flex:none;font-size:var(--t-label)}
  .nego-round-name{font-size:var(--t-meta);font-weight:var(--w-title)}
  .nego-round-count{font-size:var(--t-label);color:var(--n-ink-soft);margin-left:auto}
  /* The rows of the version selector. Browsers on a computer honour a colour on
     an option; Safari and phones draw the operating system's own menu and will
     ignore it. The "Round 1 -" on the front of every label carries the same
     meaning either way, so nothing is lost where the colour does not land. */
  .nego-vsel option.closed{color:var(--n-closed,#8c2f28)}
  .nego-vsel option.live{color:var(--n-ink)}
  .nego-round-body{display:none;padding:0 9px 9px}
  .nego-round.open .nego-round-body{display:block}
  .nego-round-note{font-size:var(--t-label);line-height:1.5;color:var(--n-ink-soft);
    padding:2px 2px 9px}
  .nego-card.is-past{cursor:default;background:var(--n-paper);opacity:.92}
  .nego-card.is-past:hover{border-color:var(--n-line)}
  .nego-st.past{margin-left:0;background:var(--n-badge-bg);color:var(--n-slate);border:1px solid #dde5ee}
  .nego-past-thread{margin-top:9px;border-top:1px dashed var(--n-line);padding-top:var(--s-2)}
  .nego-counterline{font-size:var(--t-label);color:var(--n-ink-soft);margin-bottom:7px}
  .nego-contested{border-left:2px solid var(--n-reject);background:var(--n-del-bg);border-radius:var(--radius);
    padding:6px 9px;margin-bottom:var(--s-2);font-size:var(--t-label);line-height:1.5;color:var(--n-ink)}
  .nego-hash{font-family:var(--n-font-mono);font-size:var(--t-label);color:var(--n-slate-soft);
    background:var(--n-badge-bg);border:1px solid #dde5ee;border-radius:var(--radius);padding:var(--s-1) 7px;
    margin-bottom:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nego-acts{display:flex;gap:6px}
  .nego-acts button{flex:1;border-radius:var(--radius);padding:6px 0;font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);
    border:1.5px solid transparent;background:var(--n-paper);cursor:pointer;transition:all var(--dur-1) ease}
  .nego-acts .b-acc{border-color:var(--n-accept);color:var(--n-accept)}
  .nego-acts .b-acc:hover{background:var(--n-accept);color:#fff}
  .nego-acts .b-rej{border-color:var(--n-reject);color:var(--n-reject)}
  .nego-acts .b-rej:hover{background:var(--n-reject);color:#fff}
  .nego-acts .b-dis{border-color:#c9d5e1;color:var(--n-slate-soft)}
  .nego-acts .b-dis:hover{background:var(--n-badge-bg)}
  .nego-acts .b-dis.has-thread{border-color:var(--n-slate-soft)}
  /* ---- somebody is waiting on an answer ----
     The count could not say this. "Discuss (2)" reads the same whether the last
     word was theirs an hour ago or yours a moment ago, so a question addressed
     to you sat on a card looking exactly like a settled conversation. Amber is
     the colour this product already uses for an open point, and it stops the
     moment the thread is opened — a light that never goes out is a light people
     stop seeing. */
  .nego-acts .b-dis.has-unread{border-color:var(--st-amber-dot);color:var(--st-amber-fg);background:var(--st-amber-bg);
    animation:negoUnread 1.2s ease-in-out infinite}
  @keyframes negoUnread{
    0%,100%{background:var(--st-amber-bg);box-shadow:0 0 0 0 rgba(184,134,43,0)}
    50%{background:#f7e9c8;box-shadow:0 0 0 3px rgba(184,134,43,.28)}
  }
  .nego-acts .b-undo{border-color:#c9d5e1;color:var(--n-ink-soft);flex:0 0 auto;padding:6px var(--s-3)}
  .nego-acts .b-undo:hover{background:var(--n-canvas)}
  /* Tertiary on purpose. Changing an answer that has already gone to the other
     side is a real thing to be able to do and a rare thing to want, so it reads
     as a link beside the verbs rather than as a third verb among them. */
  .nego-acts .b-redecide{flex:0 0 auto;border:0;background:none;padding:6px var(--s-2);
    color:var(--n-slate-soft);text-decoration:underline;font-weight:var(--w-strong)}
  .nego-acts .b-redecide:hover{color:var(--n-slate)}
  .nego-acts .b-wdr{border-color:var(--n-slate-soft);color:var(--n-slate);padding:6px 10px}
  .nego-acts .b-wdr:hover{background:var(--n-slate);color:#fff}
  /* ---- sending decisions, from the index ----
     The send sits with the decisions it sends, under the bulk pair, because
     that is where the decisions are made. It used to be in the top bar next to
     verbs about the whole deal, where it read as a third answer to the deal
     rather than the postbox for the answers already given. */
  .nego-index-send{margin-top:9px;border-top:1px dashed var(--n-line);padding-top:9px}
  .nego-index-send button{width:100%;border:0;border-radius:var(--radius);padding:var(--s-2) 0;font:inherit;font-size:var(--t-meta);
    font-weight:var(--w-title);color:#fff;background:var(--n-slate);cursor:pointer;transition:filter var(--dur-1) ease}
  .nego-index-send button:hover{filter:brightness(1.12)}
  /* ---- decisions that have not left the browser ----
     Held answers are the one state on this screen with a deadline attached to
     nothing: the reader has decided, the other side has heard none of it, and
     the page looks finished. It pulses between the room's two blues until the
     button is pressed, and there is nothing to switch off afterwards — the
     control it lives on stops being rendered the moment there is nothing held.
     The .nego-pulse class is deliberately UNSCOPED: the counterparty's own
     postbox (#pt-nego-send) sits on their page rather than inside the room, and
     one animation for both is one thing to keep right. */
  .nego-pulse{animation:negoPulseBlue 1.2s ease-in-out infinite}
  @keyframes negoPulseBlue{
    0%,100%{background:#33475c;box-shadow:0 0 0 0 rgba(69,106,143,0)}
    50%{background:#5b83ad;box-shadow:0 0 0 4px rgba(69,106,143,.30)}
  }
  .nego-index-send .why{display:block;font-size:var(--t-label);line-height:1.45;color:var(--n-ink-soft);margin-top:5px}
  .nego-bulk{display:flex;gap:var(--s-2);margin-top:10px}
  .nego-bulk button{flex:1;border:0;border-radius:var(--radius);padding:7px 0;font:inherit;font-size:var(--t-meta);
    font-weight:var(--w-title);color:#fff;cursor:pointer;transition:filter var(--dur-1) ease}
  .nego-bulk .b-acc{background:var(--n-accept)}
  .nego-bulk .b-rej{background:var(--n-reject)}
  .nego-bulk button:hover{filter:brightness(1.08)}
  .nego-bulk button:disabled{opacity:.45;cursor:not-allowed;filter:none}

  /* ---- threads on a fingerprint ---- */
  .nego-thread{margin-top:10px;border-top:1px dashed var(--n-line);padding-top:10px;display:none}
  .nego-thread.open{display:block}
  .nego-thead{display:flex;align-items:center;gap:var(--s-2);margin-bottom:7px}
  .nego-tlabel{flex:1;min-width:0;font-size:var(--t-micro);font-weight:var(--w-title);letter-spacing:.5px;
    color:var(--n-ink-soft)}
  /* The way back to a card the size it was, at the top of the thread so a long
     conversation never puts it out of reach. */
  .nego-tmin{flex:none;border:1px solid var(--n-line);background:var(--n-paper);
    color:var(--n-ink-soft);border-radius:var(--radius);padding:2px 9px;font:inherit;font-size:var(--t-label);
    font-weight:var(--w-title);cursor:pointer;transition:background var(--dur-1) ease,color var(--dur-1) ease}
  .nego-tmin:hover{background:var(--n-badge-bg);color:var(--n-slate)}
  /* A CEILING ON THE CONVERSATION. Without it one change with a dozen replies
     fills the index and pushes every other change on the table off the screen.
     The thread keeps its own scroll; the card keeps its shape. */
  .nego-tbody{max-height:260px;overflow-y:auto;padding-right:2px;
    display:flex;flex-direction:column;gap:6px}
  .nego-compose{display:flex;gap:6px;margin-top:var(--s-2)}
  .nego-compose input{flex:1;min-width:0;border:1px solid var(--n-line);border-radius:var(--radius);
    padding:6px 9px;font:inherit;font-size:var(--t-meta);background:var(--n-paper);outline:none}
  .nego-compose input:focus{outline:2px solid var(--n-focus);outline-offset:1px;border-color:transparent}
  .nego-compose button{background:var(--n-slate);color:#fff;border:0;border-radius:var(--radius);padding:0 var(--s-3);
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);cursor:pointer}
  .nego-compose button:hover{filter:brightness(1.12)}

  /* ---- the status bar ---- */
  .nego-status{flex:none;display:flex;align-items:center;gap:0;background:var(--n-slate-deep);
    color:#c6d2de;font-size:var(--t-label);padding:0 var(--s-4);height:30px;overflow-x:auto}
  .nego-status .seg{display:flex;align-items:center;gap:6px;padding:0 14px;
    border-right:1px solid rgba(255,255,255,.12);white-space:nowrap}
  .nego-status .seg:first-child{padding-left:0}
  .nego-status .seg:last-of-type{border-right:none}
  .nego-status .dot{width:7px;height:7px;border-radius:50%;flex:none}
  .nego-status .dot.warn{background:#e2a33c}
  .nego-status .dot.ok{background:#4caf7d}
  .nego-status .spacer{margin-left:auto}

  /* ---- embedded mode ----
     The same panes without the room's chrome, for anywhere that mounts the
     component inside an existing page. */
  #nego-root{display:flex;flex-direction:column;gap:10px;height:100%;min-height:0;
    flex:1;width:100%;min-width:0;background:var(--n-canvas);
    font-family:var(--n-font-ui);color:var(--n-ink)}
  #nego-root .nego-work{border:1px solid var(--n-line);border-radius:var(--radius);overflow:hidden}

  /* ---- responsive ----
     The baseline pane is the first thing to go, then the index becomes a
     drawer — the prototype's order, and the right one: the working copy and
     the decisions matter more than the reference. */
  @media (max-width:1120px){
    .nego-work{grid-template-columns:
      calc(100% - var(--nego-c) - 6px) 6px var(--nego-c)}
    .nego-work.idx-off{grid-template-columns:100%}
    .nego-pane.baseline,.nego-rz-a{display:none}
  }
  /* Below the gutter's worth of width the badge stops being margin-anchored and
     sits above its clause instead: same fingerprint, no longer in a margin
     there is no room for. */
  @media (max-width:900px){
    .nego-pane.working .nego-doc{padding-left:38px}
    .nego-badge{position:static;display:inline-block;margin:0 0 6px}
  }
  @media (max-width:760px){
    .nego-work{grid-template-columns:100%;position:relative}
    .nego-rz{display:none}
    .nego-pane.index{position:absolute;right:0;top:0;bottom:0;width:min(88vw,335px);z-index:6;
      box-shadow:var(--n-shadow-pop);transform:translateX(105%);transition:transform var(--dur-3) ease}
    .nego-pane.index.open{transform:translateX(0)}
    #nego-drawer{display:grid !important}
    .nego-crumbs .path{display:none}
  }
  #nego-drawer{display:none;position:absolute;right:14px;bottom:44px;z-index:7;width:46px;height:46px;
    border-radius:50%;place-items:center;background:var(--n-slate);color:#fff;border:0;
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);box-shadow:var(--n-shadow-pop);cursor:pointer}

  /* MOTION IS THE DECORATION, NOT THE MESSAGE. With animation off, both signals
     have to survive as colour — a reader who has asked for no movement is not
     asking to be told less. */
  /* ---- THE DECISION LIST NEEDS ROOM TO SHOW A DECISION ----
     Measured on a 1080p laptop at 150% scaling (a 590px page): the list was
     given 83px of height for a card 110px tall, so the reader saw a sliver of
     one change with the bulk buttons pressed against it. The list is the
     point of the panel; everything above it is furniture, so on a short
     window the furniture gives way first. The 90px tail on the scroller was
     the single biggest offender — it exists to clear the floating action bar,
     which is not that tall. */
  @media (max-height:820px){
    .nego-index-head{padding:9px 14px var(--s-2)}
    .nego-bulk{margin-top:7px}
    .nego-index-scroll{padding:9px 10px 56px}
  }
  @media (max-height:680px){
    .nego-index-head{padding:7px var(--s-3) 6px}
    .nego-track{margin-bottom:5px}
    .nego-bulk{margin-top:5px}
    .nego-bulk button{padding:5px 0}
    .nego-index-scroll{padding:7px 9px var(--s-10)}
  }

  @media (prefers-reduced-motion:reduce){
    .nego-scroll,.nego-index-scroll{scroll-behavior:auto}
    .nego-room *,#nego-root *{transition:none !important;animation:none !important}
    .nego-pulse{animation:none !important;background:#5b83ad}
    .nego-acts .b-dis.has-unread{animation:none !important;background:#f7e9c8;
      border-color:var(--st-amber-dot);color:var(--st-amber-fg)}
  }
</style>`;
}

/* THE DESIGN'S LAYOUT, APPLIED OVER THE ENGINE'S MARKUP.
   The workbench renders two documents side by side — the baseline and the
   working copy — because that is what the contract tab and the room are for,
   and a test is named for it ("both sides, one screen"). The design's Redline
   page shows the contract ONCE with the marks on it, and gives the freed width
   to the changes.
   That difference is presentational, so it is done here in CSS and scoped to
   .redline-page. negoPanesHtml is untouched, which is why the contract tab and
   the room keep both documents and their test keeps passing. The baseline is
   not lost from this page either: the working pane's own version selector still
   reaches it. */
function redlineLayoutCss(){
  if (document.getElementById('redline-layout-css')) return;
  const s = document.createElement('style');
  s.id = 'redline-layout-css';
  s.textContent = `
  /* ONE TYPE SCALE, ONE JOB. --rl-doc-type is the document canvas — set to
     read like the Doc page's contract sheet, so switching tabs never changes
     the size of the wording being judged. Declared once so it cannot drift
     within itself. --rl-type, the card scale, RETIRED WITH ITS LAST CONSUMER
     (16 Aug 2026): the routing row carries no wording, its own sizes are the
     literal chrome sizes every card element always had, and a token nothing
     reads is a token nobody can read. */
  ${''/* ---- THE MARKS' OWN TOKENS, IN THIS PAGE'S OWN NAMESPACE ----
     (26 Aug 2026, and it is the clothes-follow-the-builder lesson one layer
     deeper than this file has met it before.) .nego-ins and .nego-del are
     UNSCOPED and read the four n-tokens, which the ROOM declares on its own
     selectors. On the negotiation page they resolve because the paper sits
     inside a nego-namespaced ancestor; the CLAUSE EDITOR draws that same paper
     on a page with no room around it, so var(--n-ins-fg) resolved to nothing,
     the colour declaration was dropped outright, and every insertion and
     deletion came out in the document's own ink — a redline with no red in it.

     WHY THEY ARE DECLARED HERE AND NOT ADDED TO THE ROOM'S LIST: that block
     already carries two selectors that are not the room, and both are
     nego-namespaced on purpose — the room's sheet may not reach outside the
     component's own namespace, and f36 is the net that says so. This page's
     sheet is where this page's namespace belongs.

     THEY MUST AGREE WITH THE ROOM'S, VALUE FOR VALUE, or one contract would
     read in two palettes depending on which page it was opened from. Three of
     the four are the platform token itself and cannot drift; the fourth is a
     literal and f36 reads the two sheets against each other rather than
     trusting this comment.

     ON THE NEGOTIATION PAGE THIS MOVES NOTHING and that is what makes it safe:
     the room's own selector is nearer the marks and defines the same values, so
     it goes on winning for its own subtree. Measured before it was written. */}
  /* ---- THE MEMO'S QUOTED WORDING CARRIES THE MARK TOKENS TOO ----
     (owner-asked 9 Sep 2026: show the full quotes, not the card's shorthand.)
     The nego-ins and nego-del classes are UNSCOPED and read the n-ins-fg and
     n-del-fg tokens, and those are declared on the room and on this page — so a
     redline drawn ANYWHERE ELSE loses its colour declaration outright and every
     insertion and deletion comes out in the document's own ink. The memo is
     drawn in the shell's own side panel, a body-level sibling of both, which
     is exactly the fault this codebase has already paid for once. Its wording
     block joins the list; it needs these four and nothing else. */
  ${''/* THE DEAL BOARD HAS A SECOND HOST (the one-page Home plan, stage 4): Home's
         Board draws it in .hb-cv-deal, which is not the Negotiate page (code
         reads .redline-page as "that page is up"). So each rule on the board's
         own parts — .db-*, .rl-cp-src, the scale — names .hb-cv-deal beside
         .redline-page, and the two read alike. */}
  .redline-page, .ng-memo-wording, .hb-cv-deal{
    --n-ins-bg:#e4f1ea; --n-ins-fg:var(--st-green-fg);
    --n-del-bg:var(--st-ruby-bg); --n-del-fg:var(--st-ruby-fg)}
  /* The block renderer emits an h4 for a heading line, which at a heading's own
     size would be the largest thing in the memo. Everything in this block reads
     at the memo's own size; what tells the wording apart is the marks. */
  .ng-memo-wording p, .ng-memo-wording h4{
    margin:0 0 4px;font-size:var(--t-meta);line-height:1.5;
    font-weight:var(--w-body);color:var(--color-text)}
  .ng-memo-wording > :last-child{margin-bottom:0}
  .redline-page{--rl-doc-type:15px;
    ${''/* THE ACTS' OWN WIDTH, and the floor the row's second track stops at.
           Accept and Reject at 12px/700 plus the ⋯, with the row's two 12px
           gaps between them — MEASURED at 126px, and a pixel of slack because a
           track that is exactly its content clips on the next rounding. It is a
           token rather than a number in the grid so the next type pass moves
           one value rather than hunting one. */}
    --rl-verb-floor:127px;
    ${''/* ---- THE PENCIL'S OWN RESERVE, SAID ONCE (15 Sep 2026) ----
           The pencil is pinned out of the clause's heading row
           (position:absolute;right:0), so anything left in the flow runs
           straight under it; the heading and the ladder chip each hold this
           width open for it. It was the number 62 typed into both of them.

           IT IS A TOKEN NOW because a THIRD face joined that box: the Done
           pencil, which carries a word beside its glyph and is therefore
           wider. The reserve has to fit the WIDEST face the box can wear, or
           the row moves when the face changes - which is the whole of Young's
           15 Sep ruling that nothing may move when a cursor enters a clause.
           MEASURED on a real page at the reader's own type size, Done is the
           widest at 74px; 78 is that plus the slack a track that is exactly
           its content needs on the next rounding. */}
    --rl-pill-reserve:78px;
    ${''/* ---- THE CONTROL ROW'S OWN HEIGHT, SAID ONCE (19 Sep 2026) ----
           It was the number 44 typed into .rl-tabrow and nowhere else, which
           was fine while nothing else needed to know it. Focus mode does now:
           it gives that row the page's own top padding (see .rl-focus below)
           and has to state the resulting height, or the padding comes out of
           the row's 44 and every control in it is squashed by 16px. Two places
           that must agree about one number is a token, not a second literal —
           PIN THE RELATION, NOT THE NUMBER. */}
    --rl-tabrow-h:44px}
  /* ---- THE HEADER IS A BAND, NOT A CARD ----
     It used to be drawn as a panel — surface fill, a 1px border, a radius and a
     card shadow — sitting inside a page that already has its own frame and
     18px of gutter. Two rounded edges a few pixels apart is the "double border"
     that reads as a box inside a box, and at the top of the page it is the
     first thing the eye lands on. The header carries a title, a round tag and
     the actions; none of that needs a container to be legible, so the container
     is gone and the row sits flat on the page beside the document below it.

     AND IT IS ONE ROW. The title used to sit above an explanatory sub-banner,
     with the actions wrapping onto a third band on ordinary laptop widths —
     three tiers of chrome before a word of the contract. The sub-banner is
     gone (the wall bar carries the one fact that matters), and the title
     ellipsizes rather than pushing the actions off the line, so the strip
     stays a strip at any width the three-column grid itself supports. */
  /* ONE quiet line. It wears .room-quiet's clothes (index.html) so this strip
     and the contract page's status line are visibly the same object. */
  /* ---- ONE HEIGHT, ALWAYS ----
     This row wrapped: the round sentence in it grew and shrank as the counts
     changed, taking the strip from one line to two and back, and every pane
     below it moved. The sentence is gone, and the row is now told never to
     wrap and given a floor, so it is the same height with a presence chip and
     without one, with two round verbs and with none. Nothing left in it can
     wrap — the chip is capped and ellipsised, the rest are single-line
     buttons — so nowrap costs no content. */
  /* ---- THE HEAD IS PART OF THE TAB ROW NOW ----
     It was a band of its own directly under the tabs, with the tab row's
     right-hand half standing empty above it. Both jobs share one line
     (Young, 10 Aug 2026), which gives the contract a whole band of height
     back. No margin and no minimum height: the tabs set the row's height and
     the controls sit centred in it. */
  .redline-page .rl-head{display:flex;flex-wrap:nowrap;align-items:center;gap:7px;flex:none;
    align-self:stretch;padding-bottom:0}
  /* The gap that pushes them right. Its own element rather than margin-left on
     the head, so the row still reads left-to-right in the markup. */
  .redline-page .rl-tabrow-gap{flex:1;min-width:8px}
  /* ---- AND IT DROPS TO A LINE OF ITS OWN ONLY WHEN IT REALLY DOES NOT FIT ----
     This was a width rule — one number, 1700px, measured on one screen. It was
     wrong on every other one, in both directions: a contract with no "N needs
     you" and no reviewer button is 300px narrower than the one it was measured
     on and sat on two lines at 1690 for no reason, which is the fault as
     reported ("open that available space to the contract"). A single number
     cannot answer a row whose content changes with the round.

     SO THE ROW WRAPS ON CONTENT — plain flex-wrap, which is exactly the "only
     if it does not fit" rule — and the class merely RECORDS what the browser
     decided, because two things have to follow the wrap and neither is
     expressible in CSS. rlFitTabRow is the observer; it measures with the class
     off and puts it back, so it never reads its own effect.

     THE RULE UNDER THE TABS IS THE FIRST OF THE TWO. .room-tabrow carries the
     row's bottom border and the tabs pull their own underline down onto it — so
     on a wrapped row the border is under the CONTROLS and the active tab's
     underline is stranded in mid-air above them. The gap is already a
     full-width, zero-height element sitting exactly between the two lines,
     which makes it the honest place for that rule. */
  .redline-page .rl-tabrow{flex-wrap:wrap;background:var(--color-surface);margin:0;padding:0 var(--s-6);
    min-height:var(--rl-tabrow-h);gap:var(--s-3);align-items:stretch;box-shadow:inset 0 -1px var(--color-divider);
    border-bottom:0}
  /* A FLOOR, NOT A CEILING (the owner's list, 27 Sep 2026): at a fixed height
     a row that did wrap onto a second line spilled that line over the paper.
     The fit ladder below still tightens it first, so one line stays 44px. */
  /* ---- BUT BEFORE IT WRAPS, IT TIGHTENS ----
     Reported off two laptops side by side (Young, 10 Aug 2026): on a ThinkPad
     the controls dropped to a second line below the tabs, and that line comes
     straight out of the contract's height — "the space for the contract has to
     be maintained at all times". ThinkPad-class screens (1366–1536px of window)
     are the ordinary corporate laptop, not an edge case, so the second line
     cannot be the ordinary answer there.

     So rlFitTabRow tries middle steps first, where every control keeps its box
     and its press but the things that repeat what a tooltip already says stand
     down. That was ONE step and is now four — see the next comment, which is
     where the rungs and the reason for them are written out. */
  /* ---- AND IT FOLDS ONE RUNG AT A TIME (owner-reported, 13 Aug 2026) ----
     The tighten step was ALL OR NOTHING, and that is the fault as photographed
     twice, with the nav rail open and collapsed: "even though I have
     significant space where I have highlighted, the buttons should not be
     minimized."

     MEASURED, at a 1280px window: the row is 1166px wide and its contents want
     1167. One pixel. The fold then took the words off both purple buttons, the
     way-out button, Publish Round's counts and the type readout at once —
     freeing 402px, which became an empty gap in the middle of the row with
     glyphs at either end. The ladder was right and its bottom rung was a cliff.

     So the middle step is now FOUR rungs, and each one gives up exactly one
     named thing. Cumulative — trim stays on under lite, lite under half and so
     on — so each rule below is written once, on the rung where that loss
     happens:

       trim   whitespace. Nothing disappears at all.
       lite   the commentary: Publish Round's counts, the type readout. Both
              are restated in a tooltip a hover away.
       half   the way-out button's WORD. Its count stays — a door reading "3"
              still says what is behind it; a bare arrow does not.
       tight  the two purple buttons fold to their glyphs. LAST, because these
              are the words the report was about.

     Only if even tight does not fit does the row wrap, with the full words
     back — a line of its own has room for them. The words are spans precisely
     so all of this is a paint decision: textContent never changes, which is
     also why every test that reads the labels still can. */
  .redline-page .rl-glyph{display:none}
  .redline-page .rl-tabrow.rl-tabrow-trim .rl-head{gap:5px}
  .redline-page .rl-tabrow.rl-tabrow-trim .rl-seg{padding:0 7px}
  .redline-page .rl-tabrow.rl-tabrow-trim .rl-needs{padding:0 9px;gap:6px}
  /* The stepper joined this row on 13 Aug 2026 and folds like everything else
     on it: the readout stands down and the two buttons stay, because A⁻ and A⁺
     are the control and "15px" is the commentary. display:none rather than a
     rewrite — textContent never changes, which is what the suite reads. */
  .redline-page .rl-tabrow.rl-tabrow-lite .rl-send-detail{display:none}
  .redline-page .rl-tabrow.rl-tabrow-lite .rl-type-out{display:none}
  /* The way back keeps its own rules rather than sharing a selector with the
     purple buttons: it folds for the same reason and is not the same control,
     and it folds one rung EARLIER now — a door with a count on it survives
     losing its word better than a verb survives losing its. */
  ${''/* "Open document" keeps its word at every width (10 Oct 2026): it is the way back now, and a word-less button would say nothing. */}
  .redline-page .rl-tabrow.rl-tabrow-half .rl-livelist{padding:6px var(--s-2);gap:5px}
  .redline-page .rl-tabrow.rl-tabrow-tight .rl-pb-btn .rl-word{display:none}
  .redline-page .rl-tabrow.rl-tabrow-tight .rl-pb-btn .rl-glyph{display:inline}
  .redline-page .rl-tabrow.rl-tabrow-tight .rl-pb-btn{padding:6px 9px}
  .redline-page .rl-tabrow.rl-tabrow-wrap{border-bottom:0}
  .redline-page .rl-tabrow.rl-tabrow-wrap .rl-tabrow-gap{flex-basis:100%;min-width:0;height:0;
    border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-tabrow.rl-tabrow-wrap .rl-head{flex-wrap:wrap;padding:9px 2px 2px;
    align-self:stretch;width:100%}
  /* The middle pane's head went with the head (see redlinePanesHtml). */
  .redline-page .rl-head-tools{display:flex;align-items:center;gap:var(--s-2);flex-wrap:wrap;flex:none}
  /* WRAPS: this strip carries tabs, round, stepper, focus, the contract jump
     and the playbook pass — on a laptop width they over-subscribe one row, and
     nowrap answered that by clipping the jump mid-word. A second line is the
     honest shape. (It carried the presence pill too, which was the widest item
     on it and the reason the wrap was written; the pill is gone and the wrap
     stays, because the remaining six still over-subscribe a 1366px row.) */
  .redline-page .rl-head-id{display:flex;align-items:center;gap:9px var(--s-2);min-width:0;flex:1;flex-wrap:nowrap}
  /* ---- THE SHELL'S OWN STYLES HAVE GONE WITH THE SHELL ----
     This page used to draw its own title card — back arrow, name, status,
     Share/Import/Compare — and roughly forty lines of CSS dressed it. Both
     pages call roomHeadHtml now, so the markup went and the rules stayed:
     dead selectors matching nothing, which is how a stylesheet stops being
     readable. Removed. Nothing referenced them; the head is styled once, in
     index.html, where the contract page styles it too. */
  /* The room's tab row on this page. The tabs themselves are styled once, in
     index.html, because the contract page draws the same row.

     ---- THE 2px MARGIN WAS A GREY SEAM (owner-asked 23 Aug 2026) ----
     It read "the same 2px side padding the strip below it has", and that stopped
     being true when this page took the mock-up's white head on 22 Aug: the head
     above went full-bleed (measured x=256 w=1234) and this row kept margin
     0 2px 2px, so it drew at x=258 w=1230 with two pixels of page ground down
     each side and two more beneath it — a grey hairline framing the lower half
     of a band that is meant to read as one white object. The row is flush now,
     and the first tab still starts on the head's own vertical because both
     carry the same 24px padding. Set no margin here again. */
  .redline-page .rl-tabrow{margin:0;flex:none;align-items:stretch;gap:var(--s-2)}
  .redline-page .rl-tabrow #rl-contract-jump{align-self:center;max-width:260px}
  /* The tab group is the only thing in this row that stretches; the round tag
     rides at its centre rather than being pulled to the row's full height. */
  .redline-page .rl-tabrow .rl-round{align-self:center}
  .redline-page .rl-round{flex:none;font-size:var(--t-label);font-weight:var(--w-title);padding:2px var(--s-2);border-radius:var(--radius);
    background:var(--st-amber-bg);color:var(--st-amber-fg);border:1px solid color-mix(in srgb,var(--st-amber-dot) 25%,transparent)}
  /* ---- THE TEXT-SIZE STEPPER ----
     A⁻ / readout / A⁺ in a slate pill (the reference's bg-slate-100 p-1
     rounded-xl border-slate-200), the buttons w-6 h-6 white. It steps
     --rl-doc-type, the one token the whole canvas is set from, and the
     readout is the live value — mono, because it is a measurement. Defined
     here and reused verbatim by the Doc tab's toolbar (contract.js calls
     redlineLayoutCss() first), so the two strips render the same control. */
  .rl-type-step{display:flex;align-items:center;gap:var(--s-1);flex:none;
    background:var(--color-neutral-100);border:1px solid var(--btn-edge);padding:var(--s-1);border-radius:var(--radius)}
  .rl-type-step button{width:24px;height:24px;flex:none;display:inline-grid;place-items:center;
    background:#fff;border:1px solid var(--color-divider);border-radius:var(--radius);cursor:pointer;
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);color:var(--color-neutral-700);line-height:1;
    transition:background var(--dur-1),border-color var(--dur-1)}
  .rl-type-step button:hover{background:var(--color-bg);border-color:var(--color-neutral-300)}
  .rl-type-step button:disabled{opacity:.4;cursor:not-allowed}
  .rl-type-step .rl-type-out{min-width:34px;text-align:center;font-family:var(--font-mono);
    font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700)}
  /* NEUTRAL-300 IS A SURFACE AT NIGHT, NOT AN INK. In dark it answers #475569,
     which is the same shade this ramp uses for panel borders - so the stepper's
     own glyphs measured 2.36:1 on the page ground where AA wants 4.5, and the
     readout beside them the same. The label shade is what 12px reading text
     wears everywhere else in this product; measured after, 8.1:1. */
  /* ---- ONE SHELL FOR EVERY CONTROL ON THIS ROW ----
     34px tall, 9px radius, on the hairline. Colour is reserved for the one
     primary act (Publish Round) and for small status dots, so the strip reads
     as one object rather than as five competing buttons. The pressed face of a
     segmented pair is RAISED — white on the tray with a shadow under it —
     rather than filled with the accent: two accent fills on one row would
     compete with the act. */
  /* ---- THE CONTROL CARRIES ITS OWN CLOTHES (15 Aug 2026) ----
     These were scoped to .redline-page, which is the mounted component — right
     while every segmented control in the product sat inside one. The reading
     switch is drawn in the counterparty's page HEADER now, which is beside the
     mount and not in it, so the scoped rules did not reach it and the three
     words rendered as one run of unstyled text: "RedlinedAs agreedWith
     changes". Caught by a screenshot; jsdom resolves no cascade and would never
     have seen it.
     So the selector follows the BUILDER rather than one of its homes — one
     control, one set of clothes, wherever rlReadSegsHtml puts it. The
     .redline-page copies are kept beside them at the same specificity so
     nothing inside the mount changes weight. */
  .rl-segwrap,
  .redline-page .rl-segwrap{display:flex;align-items:center;gap:3px;background:var(--color-neutral-100);
    border:1px solid var(--color-divider);padding:3px;border-radius:var(--radius);height:34px;flex:none}
  /* 10px, not 12: five of these sit on the tab row and the four pixels each
     one gives back are what lets a 1600px laptop keep the controls up there
     instead of dropping them to a line of their own. */
  .rl-seg,
  .redline-page .rl-seg{border:0;background:none;font:inherit;font-size:var(--t-meta);font-weight:var(--w-body);
    height:26px;padding:0 10px;border-radius:var(--radius);cursor:pointer;color:var(--color-neutral-500);
    white-space:nowrap;transition:background var(--dur-1),color var(--dur-1)}
  .rl-seg.on,
  .redline-page .rl-seg.on{background:var(--color-surface);color:var(--color-text);font-weight:var(--w-strong);
    box-shadow:0 1px 2px rgba(15,23,42,.08)}
  /* ---- WHAT IS WAITING ON YOU ----
     A quiet button with an amber dot: the dot is the news, the words are the
     count and the arrow says it goes somewhere. Deliberately NOT filled — it
     is a way into the work, not the act that ends the round. */
  .redline-page .rl-needs{display:flex;align-items:center;gap:var(--s-2);height:auto;flex:none;border:0;
    background:none;border-radius:var(--radius);padding:0;font:inherit;font-size:var(--t-meta);font-weight:var(--w-body);
    color:var(--st-amber-fg);cursor:pointer;white-space:nowrap}
  .redline-page .rl-needs:hover{border-color:var(--color-neutral-400);color:var(--st-amber-fg);
    background:none;text-decoration:underline}
  .redline-page .rl-needs-dot{width:8px;height:8px;border-radius:var(--radius);background:var(--st-amber-dot);
    flex:none;animation:none}
  .redline-page .rl-needs-go{display:inline-flex;align-items:center;color:var(--color-neutral-400)}
  .redline-page .rl-needs-go svg{width:var(--btn-ic);height:var(--btn-ic)}
  /* ---- THE FLOATING NOTICES ----
     Bottom-right, over the page, never a band above the contract. See the note
     at the markup for why. Capped so a long sentence cannot become a panel,
     and pointer-events only on the cards themselves so the empty column below
     them does not swallow clicks on the document. */
  ${''/* ---- IN FLOW, NEVER OVER THE PAGE (owner-asked 23 Aug 2026: "I do not
         want anything floating over the page") ----
         This was position:fixed at the bottom-right, 344px wide, sitting on top
         of whatever the reader was looking at — measured on the contract room,
         over the Checks card and the activity feed, with no way to dismiss it
         since the fold was removed the day before.
         It is an ordinary block now: full width of the surface that mounts it,
         above the work rather than across it. pointer-events:none went with
         the fixed position — it existed so a mostly-empty floating layer would
         not swallow clicks meant for the document underneath, and in flow there
         is nothing underneath. The cards keep their own pointer-events:auto,
         which is now simply the default. */}
  .rl-notices{display:flex;flex-direction:column;gap:9px;margin:0 0 10px}
  .rl-notices:empty{display:none;margin:0}
  ${''/* ---- A CARD FLOATS; A ROW SITS IN FLOW ----
         The reading notice was drawn as a card — caption over a paragraph over
         a button — which is right for something floating in a corner and wrong
         the moment it takes a row above the contract: MEASURED at 109px, which
         is a band across the top of the work, and this product has an owner
         rule against exactly that (12 Aug 2026). So in the in-flow stack it
         lays out as ONE LINE: what you are reading, and the way back, side by
         side. It measures about a quarter of what it did.
         SCOPED TO THE READING NOTE. rlOneNoticeHtml's band — a review that is
         holding you, or a desk that is — genuinely has more to say than fits on
         a line, and it is rarer still; it keeps the card. */}
  .rl-notices #rl-read-note{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
    padding:7px var(--s-3)}
  .rl-notices #rl-read-note .rl-note-t{margin:0;flex:1;min-width:180px}
  .rl-notices #rl-read-note .rl-note-btn{margin-top:0;flex:none}
  .rl-note-card{pointer-events:auto;border:1px solid var(--color-divider);
    background:var(--color-surface);border-radius:var(--radius);padding:var(--s-3) 14px;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34)}
  .rl-note-k{display:flex;align-items:center;gap:var(--s-2);font-size:var(--t-label);font-weight:var(--w-title);
    color:var(--color-neutral-500)}
  .rl-note-dot{width:6px;height:6px;border-radius:var(--radius);background:var(--color-neutral-400);flex:none}
  .rl-note-t{margin:6px 0 0;font-size:var(--t-body);line-height:1.5;color:var(--color-neutral-600)}
  .rl-note-btn{margin-top:10px;height:29px;border:1px solid var(--color-divider);
    border-radius:var(--radius);background:var(--color-surface);padding:0 var(--s-3);font:inherit;font-size:var(--t-meta);
    font-weight:var(--w-strong);color:var(--accent-ink-700);cursor:pointer}
  .rl-note-btn:hover{border-color:var(--accent-ink-700)}
  ${''/* ---- THE READING BAND, ON THE CLAUSE EDITOR'S PAPER ONLY ----
     (owner-asked 26 Aug 2026: the two non-editable readings say "this page is
     not editable - back to redline". SIMPLY, in the owner's own word, so it is
     one sentence and one button and nothing else.)
     Amber, because it is the reader being told a rule bites here. The way back
     is on the band and presses the reading tabs own attribute, so the band
     carries the act rather than pointing at one. It is drawn only where
     rlReadNoticeHtml is called with on:true — the negotiation page still gets
     nothing. Its rules are unscoped because they dress one builder wherever it
     draws, which is the clothes-follow-the-builder lesson this page has paid
     for three times. */}
  .rl-readnote{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
    padding:7px var(--s-3);border:1px solid var(--st-amber-line);
    background:var(--st-amber-bg);border-radius:var(--radius)}
  .rl-readnote-t{flex:1;min-width:160px;font-size:var(--t-meta);line-height:1.45;
    color:var(--st-amber-fg)}
  .rl-readnote-b{flex:none;height:26px;padding:0 var(--s-3);font:inherit;
    font-size:var(--t-label);font-weight:var(--w-strong);cursor:pointer;
    border:1px solid var(--st-amber-line);border-radius:var(--radius);
    background:var(--color-surface);color:var(--st-amber-fg)}
  .rl-readnote-b:hover{border-color:var(--st-amber-fg)}
  /* ---- THE NOTICES THAT USED TO BE BANDS ----
     The review's banner and the desk's reading band are built elsewhere (
     js/review.js and js/desk.js) and carry their own colours, because those
     colours mean something — amber is waiting, ruby is a refusal, green came
     back cleared. What they do NOT carry any more is the shape of a band:
     inside this stack they are cards, so the bottom margin they used to need
     to clear the document comes off and the stack's own gap spaces them. */
  .rl-notices .rv-banner,
  .rl-notices .dk-notice{pointer-events:auto;margin:0;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34)}
  /* They were laid out as one wide row — tag, sentence, button, all on a line
     that had the width of the page. In a 344px card that line has to wrap, and
     the button belongs under the sentence rather than squeezed beside it. */
  .rl-notices .dk-notice{flex-wrap:wrap}
  .rl-notices .dk-notice .dk-notice-txt{flex:1 1 100%;min-width:0}
  /* THE ASK RIDES THE TOP LINE (owner, 20 Oct 2026: "The ask to join could be
     at the top as well so space is not wasted at the bottom of the banner"):
     the tag, then Ask to join and the × at the right of the same line, the
     sentence the whole width under them; no line of its own for the button */
  .rl-notices .dk-notice .dk-notice-tag{order:1}
  .rl-notices .dk-notice .dk-notice-btn,.rl-notices .dk-notice .dk-notice-said{order:2;margin-left:auto}
  .rl-notices .dk-notice .dk-notice-x{order:3;align-self:center}
  .rl-notices .dk-notice .dk-notice-txt{order:4}
  .rl-notices .rv-banner [data-rv-act]{white-space:nowrap}
  /* ---- THE BELL AND THE HIDE CHIP ----
     The alerts fold to one small button (see rlFloatingNoticesHtml). Amber,
     because that is this product's "something is waiting" colour, with a dot
     riding the rim so a glance says there is news behind it. The Hide chip is
     quiet — minimising is housekeeping, not an act. Both hug the corner
     (flex-end) rather than stretching to the stack's width. */
  .rl-notices-fab{pointer-events:auto;align-self:flex-end;position:relative;
    width:42px;height:42px;border-radius:var(--radius);border:1px solid var(--st-amber-line);
    background:var(--st-amber-bg);color:var(--st-amber-fg);cursor:pointer;font-size:var(--t-section);line-height:1;
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34)}
  .rl-notices-fab:hover{filter:brightness(.97)}
  ${''/* ---- GREEN AND BLINKING WHILE THERE IS NEWS (owner-asked 23 Aug 2026) ----
         The bell is amber for WORK and green for NEWS YOU HAVE NOT SEEN — see
         rlBellIsNews for why those are two different things and only one of
         them is settled by looking.
         IT STOPS. Three seconds of pulse and then it holds the green: a control
         that flashes all afternoon is one the reader learns to look away from,
         which is the opposite of what it is for. The COLOUR stays until the
         bell is opened, so nothing is lost by the animation ending.
         AND IT RESPECTS THE READER'S OWN SETTING. Somebody who has asked their
         computer for reduced motion gets the green and no pulse at all — the
         signal is in the colour, and the movement is only an amplifier. */}
  .rl-notices-fab.is-news{border-color:var(--st-green-line);background:var(--st-green-bg);
    color:var(--st-green-fg);animation:rl-bell-news 1s ease-in-out 0s 3}
  .rl-notices-fab.is-news .rl-fab-dot{background:var(--st-green-dot)}
  @keyframes rl-bell-news{
    0%,100%{box-shadow:0 16px 36px -14px rgba(15,23,42,.34),0 0 0 0 color-mix(in srgb,var(--st-green-dot) 55%,transparent)}
    50%{box-shadow:0 16px 36px -14px rgba(15,23,42,.34),0 0 0 9px color-mix(in srgb,var(--st-green-dot) 0%,transparent)}
  }
  @media (prefers-reduced-motion:reduce){
    .rl-notices-fab.is-news{animation:none}
  }
  ${''/* IT CARRIES THE NUMBER SINCE 23 Aug 2026, because the bell now opens the
     workspace alerts panel and a door has to say how much is behind it. It was
     a bare 10px square — a dot that said "something", on a control whose whole
     job is now "how many". Sized off the digits with a min-width so 1 and 9+
     are the same object, and the surface-coloured ring is what keeps it legible
     over the bell's own amber or green face. */}
  .rl-fab-dot{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 3px;
    border-radius:var(--radius);background:var(--st-amber-dot);border:2px solid var(--color-surface);
    color:#fff;font-size:var(--t-micro);font-weight:var(--w-title);line-height:13px;text-align:center;
    font-variant-numeric:tabular-nums}
  /* ---- AND HIDE IS A CONTROL, SO IT IS COLOURED LIKE ONE ----
     Reported (Young, 12 Aug 2026): "the hide button needs to be more visible".
     It was grey on white at the corner of a floating card and read as a caption
     rather than as something to press. It takes the accent wash the rest of the
     app's quiet controls wear — the same three tokens, not a new colour — which
     is enough to say "pressable" without competing with the amber bell it turns
     back into. */
  .rl-notices-min{pointer-events:auto;align-self:flex-end;border:1px solid var(--st-steel-line);
    background:var(--st-steel-bg);border-radius:var(--radius);padding:5px 11px;font:inherit;font-size:var(--t-label);
    font-weight:var(--w-title);color:var(--st-steel-fg);cursor:pointer;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34)}
  .rl-notices-min:hover{background:var(--color-accent-200,var(--color-accent-100));
    border-color:var(--color-accent)}
  /* Focus mode is the document and nothing else, and a floating card over it
     is the "nothing else". */
  .redline-page.rl-focus .rl-notices{display:none}
  /* ---- AND THE STRIPS THAT USED TO BAND THE TOP OF THE CONTRACT ----
     "Changes returned" and "ready to sign" were full-width bands above the
     document on the Document tab, and the readiness signal was one above the
     three columns on Negotiate. They are cards in this stack now (Young, 12 Aug
     2026: "nothing draws as a full-width band across the top of the contract").
     They keep their own colours, which mean something — amber is waiting, green
     came back cleared — and lose the band's geometry: no top and bottom rule
     across the page, no flex:none row in the page's column, and their contents
     wrap inside 344px instead of stretching on one line. The inline styles on
     the builders are the band's, so these have to outrank them. */
  .rl-notices #ready-strip,
  .rl-notices #changes-strip{display:block!important;padding:var(--s-3) 14px!important;
    border:1px solid var(--color-divider)!important;border-radius:var(--radius)!important;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34);pointer-events:auto}
  .rl-notices #ready-strip{border-color:var(--st-green-line)!important}
  .rl-notices #ready-strip[data-stale="1"]{border-color:var(--st-amber-line)!important}
  .rl-notices #changes-strip{border-color:var(--st-amber-line)!important}
  .rl-notices #ready-strip > span,
  .rl-notices #changes-strip > span{display:block}
  .rl-notices #ready-strip > span + span,
  .rl-notices #changes-strip > span + span{margin-top:6px}
  .rl-notices #ready-strip > span:first-child,
  .rl-notices #changes-strip > span:first-child{display:inline-block}
  .rl-notices #ready-strip button,
  .rl-notices #changes-strip button{margin-top:10px}
  /* The spacer that pushed the button to the far right of a page-wide band has
     nothing to push against in a card, and an empty flex child with flex:1
     still claims a line of its own. */
  .rl-notices #ready-strip > span[style*="flex:1"],
  .rl-notices #changes-strip > span[style*="flex:1"]{display:none}
  /* The readiness signal keeps its own clothes (it is already a bordered box)
     and only loses the margin it needed to clear the page. */
  .rl-notices .nego-readysig{margin:0!important;pointer-events:auto;
    box-shadow:0 16px 36px -14px rgba(15,23,42,.34)}
  .rl-notices .nego-readysig .nego-tbtn{align-self:flex-start}
  /* ---- THIS ROW FOLLOWS THE PLATFORM'S BUTTON RULE (owner-asked 22 Aug 2026:
     "the theme of how the buttons are designed should continue across the
     platform") ----
     Three levels, the same three .ui-btn carries in index.html: the ordinary
     verb wears an accent border on a transparent face, and exactly ONE control
     on the page is filled. This row cannot simply USE .ui-btn — its metrics are
     load-bearing, because rlFitTabRow measures the row in pixels against a
     four-rung fold ladder — so it keeps its own 11.5px/700 sizing and takes the
     platform's FACE. Change one, change the other. */
  .redline-page .rl-btn{border:1px solid color-mix(in srgb,var(--accent-solid) 45%,transparent);
    background:transparent;color:var(--accent-ink-700);
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);padding:6px var(--s-3);
    border-radius:var(--radius);cursor:pointer;white-space:nowrap}
  .redline-page .rl-btn:hover:not(:disabled){background:color-mix(in srgb,var(--accent-solid) 10%,transparent);
    border-color:var(--accent-solid)}
  .redline-page .rl-btn:disabled{opacity:.45;cursor:not-allowed}
  /* The playbook pass keeps a colour of its own — it is the one control here
     that is not about THIS negotiation's traffic, and the violet is what tells
     a reader at a glance that pressing it changes nothing on the table. */
  .redline-page .rl-btn-alt{background:transparent;color:#6d28d9;
    border-color:color-mix(in srgb,#8b5cf6 45%,transparent)}
  .redline-page .rl-btn-alt:hover:not(:disabled){background:color-mix(in srgb,#8b5cf6 10%,transparent);
    border-color:#8b5cf6}
  /* ---- AND THE FILL CAME OFF TOO (owner-reported 23 Aug 2026: "the publish
     round button should also not be shaded") ----
     This was the page's ONE filled act, and it is the third time that rule has
     been reversed by the same hand: the contract room's lead button gave its
     fill up on 22 Aug for the same reason. The pattern is settled now — this
     owner reads a filled face as shouting, not as leading, and every head row
     in the product is flat.
     BOTH BUTTONS THAT WEAR THIS CLASS CHANGE, not just the one in the
     screenshot: Publish Round and Close Round are both .rl-btn-go, and filling
     one while flattening the other would leave the row inconsistent in a new
     way — which is exactly the report that came back last time.
     WHAT IT KEEPS is .rl-btn's accent border and ink plus its own 700 weight,
     so the act still LEADS its row by weight and position. The glow came off
     earlier for its own reason and stays off. */
  .redline-page .rl-btn-go{background:none;color:var(--accent-ink);
    border-color:var(--accent-solid)}
  .redline-page .rl-btn-go:hover:not(:disabled){
    background:color-mix(in srgb,var(--accent-solid) 10%,transparent);
    border-color:var(--accent-solid)}

  /* ---- THE BATCH SEND, AND WHY IT FLASHES ----
     An unsent draft is the one state in this workbench that looks finished and
     is not: the change is filed, fingerprinted, sitting in the index with a
     Draft badge — and the counterparty has never seen it. The send for it used
     to live at the foot of the Tracked Changes head, below the fold on a busy
     contract. So it moves to the toolbar, it counts what is waiting, and it
     pulses until the count is zero.
     It renders ONLY when there is something unsent. A permanently flashing
     control is a control people stop seeing, and one that flashes over an empty
     queue is worse than none — it is an alarm with nothing behind it. */
  .redline-page .rl-btn-blast{background:#059669;color:#fff;border-color:#059669;
    box-shadow:0 4px 14px -4px rgba(5,150,105,.65);animation:rlBlast 1.5s ease-in-out infinite}
  .redline-page .rl-btn-blast:hover{background:var(--st-green-fg);animation:none}
  .redline-page .rl-btn-blast:disabled{animation:none}
  @keyframes rlBlast{
    0%,100%{box-shadow:0 4px 14px -4px rgba(5,150,105,.65);transform:translateY(0)}
    50%{box-shadow:0 0 0 4px rgba(5,150,105,.22),0 6px 18px -4px rgba(5,150,105,.8);transform:translateY(-1px)}
  }
  @media (prefers-reduced-motion:reduce){ .redline-page .rl-btn-blast{animation:none} }

  .redline-page .rl-root{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px}
  /* The contract jump, dressed like the toolbar it sits in. It may shrink on
     a narrow window but never to nothing — a switch you cannot see is a
     contract you cannot reach. */
  /* 9ch wider than the pre-counterparty 220px, measured in the control's own
     11px mono figures — room for the name's first letters, nothing more.
     overflow:hidden so anything past the new edge disappears rather than
     stretching the toolbar.

     TYPED AS A SELECT, not left as a bare class. This block is a select's
     dress — a hard max-width, nowrap, clipped overflow, 11px mono — and while
     it named the class alone it reached anything on the page carrying that
     word. It reached a CLAUSE, and shrank the contract to 285px (see the
     rl-arrived note further down). The element selector costs nothing and
     means the next thing to be called rl-jump cannot be dressed as a dropdown
     by accident. */
  .redline-page select.rl-jump{flex:0 1 auto;min-width:96px;max-width:calc(220px + 9ch);overflow:hidden;
    text-overflow:ellipsis;white-space:nowrap;border:1px solid var(--color-divider);
    background:var(--color-surface);border-radius:var(--radius);padding:6px var(--s-2);font:inherit;font-family:var(--font-mono);
    font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-text);cursor:pointer}
  .redline-page select.rl-jump:hover{border-color:var(--color-neutral-300)}
  /* THE OPEN LIST, DRESSED TOO. Browsers draw a select's popup themselves —
     the hard black edge — unless the select opts into base-select, which
     hands the picker to this stylesheet: soft grey border, rounded, the
     app's own hover and selection tints. Browsers without base-select
     ignore all of this and keep their native popup, which is the correct
     fallback: styling degrades, the control never does. */
  .redline-page select.rl-jump,
  .redline-page select.rl-jump::picker(select){appearance:base-select}
  .redline-page select.rl-jump::picker(select){border:1px solid var(--color-neutral-300);border-radius:var(--radius);
    background:var(--color-surface);padding:var(--s-1);margin-top:var(--s-1);
    box-shadow:0 8px 24px rgba(15,23,42,.14)}
  .redline-page select.rl-jump option{font:inherit;font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-strong);
    color:var(--color-text);padding:6px 9px;border-radius:var(--radius);cursor:pointer}
  .redline-page select.rl-jump option:hover,
  .redline-page select.rl-jump option:focus{background:var(--color-neutral-100)}
  .redline-page select.rl-jump option:checked{background:color-mix(in srgb,var(--accent-solid) 12%,transparent);
    color:var(--accent-ink-700)}
  /* The playbook pass wears Jambo's violet — an AI act, visibly not one
     of the engine's own verbs, and disabled it says it is thinking. */
  /* ---- THE WAY BACK TO THE LIST ----
     NEUTRAL, not the purple of the two buttons beside it. Those are acts on
     this negotiation; this is navigation off it, and a page and an act must
     not share a colour any more than they share a word. It carries a count
     chip rather than a bare label so the door says how many are behind it —
     one reading, negoLiveList, shared with the list's own heading.
     align-self:center because the row is align-items:stretch and a door has
     no business being as tall as the control group. */
  .redline-page .rl-livelist{flex:none;align-self:center;display:inline-flex;align-items:center;
    gap:7px;border:0;background:none;color:var(--accent-ink);border-radius:var(--radius);padding:0;
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);cursor:pointer;min-height:var(--tap-min);
    transition:background var(--dur-1),border-color var(--dur-1),color var(--dur-1)}
  .redline-page .rl-livelist:hover{background:none;border-color:var(--color-neutral-400);
    color:var(--color-text);border:0}
  .redline-page .rl-livelist .rl-livelist-n{font-family:var(--font-mono);font-size:var(--t-figure);font-weight:var(--w-title);
    line-height:1.7;color:var(--color-neutral-600);background:var(--color-neutral-100);
    border:1px solid var(--color-divider);border-radius:var(--radius);padding:0 6px}
  /* ---- THE CONTROL ROW READS AS ONE ROW WITH THE ACTS ABOVE IT ----
     (Young ruled 10 Sep 2026, off a screenshot of this page with the group
     ringed: the same rule they gave the Document tab's own slot.) These sat at
     34px and 12-13px against a head row of 28px and 14px directly above them,
     so the page carried two control heights and two control sizes one under
     the other. The rung, the size and the weight are the head row's own now —
     then .ui-btn-lg, --ctl-h at --t-body, weight 400; the weight moved with
     the Compact ladder, see the last paragraph — and ONLY A SHADED SEGMENT
     IS BOLD, which is what marks the live half of a pair once the row reads at
     one weight.

     SCOPED TO .rl-head, WHICH IS THE GROUP THAT WAS RINGED. The reading tabs
     (Redlined / As agreed / With changes) share .rl-segwrap with the seat
     switch and are a 44px tab bar before the spacer, so they are excluded
     twice over: they sit outside .rl-head, and the selector says
     :not(.rl-readwrap) as well. The counterparty's header draws the same
     builders and is untouched for the same reason.

     EVERY CONTROL THE ROW DRAWS, not only the four in the screenshot — the
     head-row pin one page along records why: a rule naming today's controls is
     one the next control walks past, and a row at two sizes is what was
     reported. rlFitTabRow's fold ladder measures this row in pixels and is
     unchanged; it is re-measured in control-row-folds-verify.

     THE ROW'S ONE WEIGHT IS THE LABEL WEIGHT since the Compact ladder (Young
     picked it 26 Sep 2026): every button label is medium, so the resting
     half of a switch, the stepper's two presses and the needs chip read at
     500 beside the buttons, and the shaded half is still the one that
     stands out. Left at 400 they would have made this one row two weights
     again, which is the thing this rule was written to stop. The stepper's
     readout is a figure, not a press, and keeps the body weight. */
  .redline-page .rl-head .rl-type-step{height:var(--ctl-h);padding:0 3px}
  ${''/* the words moved, beside the zoom, the editor's own look (owner, 11 Oct 2026) */}
  .redline-page .rl-head .rl-moved{font-size:var(--t-label);font-weight:var(--w-title);white-space:nowrap;align-self:center;margin-right:4px}
  .redline-page .rl-head .rl-moved .i{color:var(--st-green-fg)} .redline-page .rl-head .rl-moved .d{color:var(--st-ruby-fg)}
  .redline-page .rl-head .rl-type-step button{font-size:var(--t-body);font-weight:var(--w-label)}
  .redline-page .rl-head .rl-type-step .rl-type-out{font-size:var(--t-body);font-weight:var(--w-body)}
  .redline-page .rl-head .rl-segwrap:not(.rl-readwrap){height:var(--ctl-h)}
  ${''/* THE HEIGHT CAME OUT OF THIS RULE ON 19 Sep 2026, and it is the cause
         rather than a dodge. This rule is about the ROW'S RUNG — one type size
         and one weight across every control the head draws — and 20px was the
         answer from the days when the lit half was a small pill floating in a
         box. Young ruled that the shading fills the whole shaded half, so the
         segment takes the BOX's height now (see the seat switch's own rule
         further down), and a 20 stated here at five classes simply outranked
         it and left 3px of page showing above and below the fill. MEASURED:
         gap 3 top / 3 bottom before, 0 and 0 after. Fixed by taking the stale
         declaration out, never by out-weighting it. */}
  .redline-page .rl-head .rl-segwrap:not(.rl-readwrap) .rl-seg{
    font-size:var(--t-body);font-weight:var(--w-label)}
  .redline-page .rl-head .rl-segwrap:not(.rl-readwrap) .rl-seg.on{font-weight:var(--w-title)}
  .redline-page .rl-head .rl-livelist{font-size:var(--t-body);font-weight:var(--w-label)}
  .redline-page .rl-head .rl-needs{font-size:var(--t-body);font-weight:var(--w-label)}
  ${''/* THE PURPLE CAME OFF (owner-asked 20 Aug 2026, off a screenshot of the
        row): the two review buttons wear the "N needs you" chip's own
        neutral clothes — surface, hairline, quiet ink — and keep their bold
        word. Tokens, so the dark theme comes free and the violet dark
        override went with the violet. */}
  .redline-page .rl-pb-btn{flex:none;border:1px solid var(--btn-edge);background:var(--color-surface);
    color:var(--color-neutral-700);
    border-radius:var(--radius);padding:6px 11px;font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);cursor:pointer;
    transition:background var(--dur-1),border-color var(--dur-1),color var(--dur-1)}
  .redline-page .rl-pb-btn:not([data-rl-dead]):hover{border-color:var(--color-neutral-400);color:var(--color-text)}
  .redline-page .rl-pb-btn:disabled{opacity:.6;cursor:wait}
  /* ---- THE COUNTERPARTY PREVIEW'S DEAD FACE (19 Aug 2026) ----
     Its own marker rather than :disabled alone, because :disabled on this
     button already means "the playbook pass is running" and wears a wait
     cursor — two states, two looks, or the reader learns neither. The button
     keeps its box (that is the whole point: nothing moves when the toggle is
     flipped), loses its colour weight and its lift, and says on hover which
     press brings it back. */
  .redline-page .rl-tabrow [data-rl-dead]{opacity:.42;cursor:not-allowed;
    box-shadow:none;filter:saturate(.35)}
  /* The presence pill's rules were here — .rl-presence and its green
     .rl-live-dot. Gone with the feature (10 Aug 2026); dead rules for a removed
     control are how one comes back by accident. */
  .redline-page .rl-actions{display:flex;align-items:center;gap:10px;flex:none;flex-wrap:nowrap}
  .redline-page .rl-btn{display:inline-flex;align-items:center;gap:6px}
  /* The wrap point is a fallback for genuinely narrow windows, not the
     ordinary laptop case — at 1400px this used to stack the actions into a
     second band, which is the vertical bloat the single strip removes. */
  @media (max-width:900px){ .redline-page .rl-head{flex-wrap:wrap} .redline-page .rl-actions{flex-wrap:wrap} }

  /* ---- FOCUS MODE ----
     .rl-focus on #view-redline hides the shell and the banner block — with
     display:none, never by removing them: the banner can hold the set-once
     counterparty email form, and it must survive the mode intact. The grid
     inherits the freed height through the flex column it already sits in; no
     measurements move.
     THE TOOLBAR STAYS, exactly as the Doc page's focus mode keeps its tab
     row: it holds the proxies (#nego-send is pressed through it), the type
     stepper, the contract jump — and the way OUT, which is the same button
     that came in, now pressed and wearing the dark face that says so. A
     control that hides itself cannot be pressed again. Esc still works
     beside it. */
  .redline-page{position:relative}
  .redline-page .rl-focus-btn{width:34px;height:34px;flex:none;display:inline-grid;place-items:center;
    background:#fff;border:1px solid var(--color-divider);border-radius:var(--radius);cursor:pointer;color:var(--color-neutral-700);
    transition:background var(--dur-1),border-color var(--dur-1)}
  .redline-page .rl-focus-btn:hover{background:var(--color-bg);border-color:var(--color-neutral-300)}
  .redline-page .rl-focus-btn.on{background:var(--color-accent-800);border-color:var(--accent-ink);color:#fff}
  /* ---- FOCUS MODE, AND WHY IT STOPPED WORKING ----
     This named .rl-shell — the title card this page used to draw for itself.
     That card is gone: both this page and the contract page share one head now.
     So the rule matched nothing, hid a single banner, and the mode did almost
     nothing at all.

     Named properly, and taken further than before, because you asked for the
     WHOLE page: the shared head, the tab row, the round line and the app's own
     furniture — the sidebar and the top strip — all stand down, and the three
     panes take the window. body.rl-focused is set by rlSetFocus, because the
     sidebar and the strip live outside this page and cannot be reached from a
     selector rooted in it. */
  ${''/* ---- AND IT MIMICS THE DOCUMENT PAGE NOW (Young ruled 19 Sep 2026) ----
         "When in negotiation page make it mimic the document page when on
         focus mode." Shown a render of the two side by side and approved.

         THIS REVERSES THE PARAGRAPH ABOVE, which is kept because its reasoning
         is what makes the reversal safe: it says the mode was "taken further
         than before, because you asked for the WHOLE page". Taken that far it
         took the READING CONTROLS with the chrome — MEASURED in a real browser
         at the parent, entering focus on this page put the top bar, the side
         rail, the head card AND the control row all at 0 height. So a reader in
         focus could not reach As agreed, With changes, the Deal board, the
         text size, the Internal/Counterparty seat or All negotiations without
         first leaving the mode they had entered to read in.

         The contract room has answered this question since it was built, and
         answers it differently: applyWsFocus hides #ws-head and #ws-strips and
         NOTHING ELSE, so the tab row stays on its white band at the top of the
         page with the paper under it. Two screens meaning two different things
         by one button is this codebase's most expensive fault class, so this
         page takes the room's answer: the HEAD CARD goes, the CONTROL ROW
         stays, and the shell is left alone.

         WHAT STAYS HIDDEN, and why it is not an exception: #rl-banner is this
         page's strip, and the room hides #ws-strips in the very same breath as
         its head. Mimicking means both.

         THE COST IS THE CONTRACT'S OWN PIXELS and the owner was shown it:
         focus used to hand the paper the whole window. Refusal 3 of the six
         questions refuses that, the owner ruled it twice and approved the
         render, so it is built. */}
  .redline-page.rl-focus .room-head,
  .redline-page.rl-focus #rl-banner{display:none}
  ${''/* ---- THE ROW KEEPS THE PAGE'S OWN GAP ABOVE IT ----
         MEASURED on the real Document tab in focus: its band is 56px — the
         room's --page-pad-t plus the 40px row — so the white starts under the
         dark bar and the row sits a page-padding down inside it. This page
         carries that padding INSIDE #ws-head (padding:var(--page-pad-t) 24px 0),
         so hiding the head takes the gap with it and the row would butt
         against the dark bar.

         The height is restated for the padding's sake: everything here is
         border-box, so padding-top alone would come out of the row's own
         height and squash the controls the row aligns to its full height. Both
         halves read the same two tokens, so neither can drift. */}
  .redline-page.rl-focus .rl-tabrow{padding-top:var(--page-pad-t);
    min-height:calc(var(--rl-tabrow-h) + var(--page-pad-t))}
  /* ---- EXCEPT ON THEIR PAGE, WHERE #rl-banner IS THE WALL LINE ----
     (15 Aug 2026, when focus mode reached the counterparty's seat.) On the
     owner's bench that banner is furniture and standing it down is the point.
     On the counterparty's it carries the ONE sentence this rulebook already
     protects from every other fold: decisions and counter-proposals stay on
     this page until you press Send. A reading posture may hide chrome; it may
     not take a promise off the screen while the reader is deciding. Same
     exception, same reason, as the notice stack's — the wall line never folds. */
  body.pw-focused .redline-page.rl-focus #rl-banner{display:block}
  ${''/* ---- THEIR PAGE KEEPS THE TIGHT PADDING; OURS GIVES IT BACK ----
         The counterparty's seat mounts this same .redline-page and takes
         .rl-focus with it, so an unscoped rule here is a change to THEIR page,
         which nobody asked for. Their shell really does stand down (their
         header is hidden by body.pw-focused, see portalWorkbenchStyle), so the
         tight padding is still right there and wrong here: on our seat the
         shell stays, and a page that keeps its chrome keeps its own margins. */}
  body.pw-focused .redline-page.rl-focus{padding:var(--s-2) 10px 10px}
  ${''/* ---- THE SHELL STAYS (19 Sep 2026) ----
         body.rl-focused used to hide #side-nav and #top-header and collapse
         #app-shell's first track to 0px. All three are gone with the ruling
         above: the Document tab's focus mode never touched the shell, and
         mimicking it means leaving the sidebar and the dark bar exactly where
         they are. The void the grid rule answered cannot come back, because
         nothing hides the sidebar any more — the explicit first track is the
         sidebar's own, as it is at rest.

         THE CLASS ITSELF STAYS SET. It is no longer read by any rule on our
         seat, and it is still the page's honest marker that focus is on: it is
         what setView clears on the way out, what the counterparty's pw-focused
         is told apart from, and what a check asks when it wants to know the
         mode really engaged. A marker with no rule on it is cheap; a mode with
         no marker is not. */}
  ${''/* ---- AND THE ZERO-WIDTH FIRST TRACK IS RETIRED WITH THEM ----
     It read: body.rl-focused #app-shell{grid-template-columns:0px
     minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}.
     Owner-reported 16 Aug 2026 — ~900px of dead white LEFT of the contract in
     focus mode — and the cause is worth keeping written down, because it is
     the trap anyone collapsing this grid will fall into again: the shell's
     main column is PINNED to grid-column:2 in index.html, deliberately, so the
     floating sidebar below 1500 cannot overlap it. Collapse the template to
     ONE column and that pin pushes the content into an IMPLICIT auto-sized
     column 2 and leaves the explicit 1fr column EMPTY on the left; the void's
     width then follows the content's own natural width, which is why a column
     of full cards hid it and a column of one-line receipts exposed it.

     It can no longer fire: nothing hides the sidebar any more, so the first
     track is the sidebar's own real width and the pin is honest by
     construction. The rule went with the two above it, in one ruling. */}
  /* The way out. The button that turned it on is inside the strip that has just
     stood down — a control that hides itself cannot be pressed again — so the
     chip is the exit, and Esc still works beside it. */
  /* ---- ONE DRESS, TWO PAGES (owner-asked 23 Aug 2026) ----
     The counterparty's page has this button too now, and it must not have a
     second look: the LOOK is unscoped, and each page keeps its own rule for
     WHEN to show it — this page on .rl-focus, theirs on body.pw-focused, which
     are genuinely different postures on genuinely different shells. Written
     the other way round (the look scoped, the showing shared) their copy draws
     as an unstyled word in the corner, which is what the first attempt did. */
  .rl-focus-exit{position:fixed;right:18px;bottom:18px;z-index:70;
    align-items:center;gap:7px;border:0;border-radius:var(--radius);cursor:pointer;
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);padding:9px 15px;
    background:var(--accent-solid,var(--color-accent));color:#fff;box-shadow:var(--shadow-md)}
  .redline-page.rl-focus .rl-focus-exit{display:inline-flex}
  .redline-page:not(.rl-focus) .rl-focus-exit{display:none}

  /* the wall — one line, replacing the engine's two banners */
  /* ---- THE CLOTHES FOLLOW THE BUILDER, NOT ONE OF ITS HOMES ----
     Third time in this file. .rl-wall is drawn THREE times and one of them —
     the counterparty's handover notice — sits in .pw-page, outside the
     .redline-page wrapper the other two are mounted in, so it rendered as
     completely unstyled text: no band, no border, no icon colour. The page
     scope stays (the negotiation page's own rules sit at that weight); the
     counterparty's page is named beside it rather than the rule being
     unscoped, because unscoping drops specificity and this file has already
     lost that fight once. */
  .redline-page .rl-wall, .pw-page .rl-wall{display:flex;align-items:flex-start;gap:9px;flex:none;
    background:var(--color-neutral-100);border:1px solid var(--color-divider);border-radius:var(--radius);
    padding:7px var(--s-3);font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-700)}
  .redline-page .rl-wall-ic, .pw-page .rl-wall-ic{flex:none;color:var(--st-amber-fg)}
  .redline-page .rl-wall b, .pw-page .rl-wall b{color:var(--color-text)}
  /* the design carries one banner. The turn strip stays in the DOM but out of
     sight: it holds #nego-send, which the header's Publish Round presses. */
  .redline-page .rl-turnwrap{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}

  /* ---- A CENTRED SHEET WITH GUTTERS, LIKE THE DOC PAGE ----
     The Doc page floats the contract as a 660px paper sheet on the page
     background, with air on both sides; this page used to draw the text
     edge-to-edge across the whole column instead, so the same agreement read
     as two different documents. The paper here now takes the Doc page's
     shape: a bounded measure, centred, white, with the sheet's own shadow —
     and the column behind it drops to the page background (see .rl-doc) so
     the gutters read as page, not as card. */
  /* ---- THE SHEET ----
     Warm ground, a warm hairline round it, a 14px radius and a long soft lift:
     paper on a desk rather than a fourth white card on a white page. The three
     values are tokens (index.html) because the Document tab, the counterparty's
     page and the phone paint the SAME sheet, and because the dark theme has to
     be able to answer differently — cream on a dark page is a stain. */
  /* ---- AND IT SCALES TO FILL THE COLUMN, LIKE THE DOCUMENT TAB ----
     (owner-asked, 13 Aug 2026: "widening the negotiation and counterparty
     pages must make the WORDING bigger, not the margin — the thing the
     Document tab already does.")

     THIS IS THE SECOND ATTEMPT, AND THE FIRST ONE IS WORTH RECORDING because
     the reasoning was careful and still wrong. The measure was a flat 720px,
     so dragging the divider bought gutter. The first fix let the SHEET grow
     toward the column with a ceiling tied to the type — more words per line,
     same size words. The owner read it on the real page and reported the
     feature still absent, and they were right: on the Document tab the
     contract visibly GROWS AND SHRINKS as the divider moves, because that tab
     scales the whole sheet. More words per line is a different thing from
     bigger words, and it is not what was asked for.

     SO THE SHEET IS FIXED AGAIN AND THE ZOOM DOES THE WORK — the Document
     tab's own mechanism, the same 660px page, the same fit-to-width maths, the
     same CSS zoom property rather than a transform. One model on all three screens
     instead of two, which is what the earlier note called the tidier answer
     while arguing against it.

     WHAT THAT NOTE WAS AFRAID OF, and why it does not apply. It said a zoom
     layer "between fourteen rectangle readers and the viewport" is where this
     codebase has been burned. True — of the GRID. Every one of those readers
     is outside the document pane: the resizer measures the grid's own width,
     the card pop-out is placed from its card in the other column, and the
     queue overlay and its rail hang off the grid as absolute children. The
     wrapper goes INSIDE the pane, so none of them is inside the zoom at all
     and the rule "do not zoom the grid" is kept literally.

     ONE READER IS INSIDE IT: the selection menu, placed from a range rectangle
     in the paper. CSS zoom is standardised and getBoundingClientRect returns
     the scaled rectangle, so a menu placed from it lands where the words are —
     asserted in the browser rather than assumed, because that is the single
     thing this change could plausibly break.

     THE CEILING IS THE DOCUMENT TAB'S: 2x. Past that a line of contract text
     stops being a contract, and it is the number that screen has been living
     with. Below a 660px column the zoom stays at 1 and the sheet simply fills
     the width, which is what the phone and any stacked layout get. */
  /* ---- THE ZOOM LAYER, AND WHY IT IS *HERE* AND NOWHERE ELSE ----
     The wrapper is INSIDE the document pane. Everything the page measures with
     a rectangle — the resizer against the grid's width, the card pop-out from
     its card, the queue overlay and its vertical rail off the grid — lives
     OUTSIDE it and is untouched by construction. The rule "do not zoom the
     grid" is kept literally: the grid never sees this.

     THE PREFERENCE IS APPLIED EXACTLY ONCE, AND IT IS APPLIED HERE, NOT IN THE
     ZOOM (changed 13 Aug 2026, owner-asked). --rl-doc-type used to be PINNED to
     15px in this rule, with the stepper riding in the zoom instead. The two
     mechanisms were interchangeable for the TEXT — on-screen size is fit ×
     preference either way — but not for the PAGE: with the preference in the
     zoom, choosing 8 shrank the sheet to half its column and left it floating
     in white space. Asked for directly ("lower it to 8 but keep the page
     filling the column"), so the zoom now carries the FIT alone, the sheet
     always fills its column, and the reader's choice is the type inside it.
     The variable is inherited from the .redline-page root, which is where
     rlSetDocType writes it — so it is still set in one place, and pinning it
     here again would take the stepper off this page altogether.

     max-width:660 makes the wrapper min(column, 660) wide: below that the
     sheet simply fills the column at zoom 1, which is what a phone and a
     stacked layout get and what they had before. */
  ${''/* THE WRAPPER CAPS NOTHING NOW. It used to be a 660px page carrier —
         the sheet inside it was exactly that wide and this element magnified
         the pair — so its own max-width was the fixed page. With the sheet
         fluid (see .rl-paper) a 660 cap here is the OLD page width quietly
         still in force: the paper obeyed its 860 and the wrapper clipped it to
         660, which is what "the sheet fills its column" was failing on. */}
  .redline-page .rl-zoom{zoom:1;max-width:none;width:100%;margin:0 auto}
  ${''/* SQUARE CORNERS ON THE SHEET (owner-asked 16 Aug 2026, both seats): a
     contract page prints square, and the rounded sheet read as an app card
     rather than paper. The radius comes off the paper and off the clause
     panel ONLY — every other rounded control on this page keeps its own. */}
  ${''/* ---- WHITE, LIKE A PAGE IN WORD (Young ruled 25 Sep 2026) ----
     The working copy's three values, the same ones the Document tab's sheet
     takes (.pg-sheet.pg-work in index.html), so the two pages cannot disagree
     about what the working copy looks like. js/pages.js draws the pages over
     it. */}
  .redline-page .rl-paper{--rl-paper-pad:56px;padding:30px 56px 34px;max-width:var(--doc-sheet-max,860px);background:var(--color-page);
    border:1px solid var(--color-page-line);border-radius:0;box-shadow:var(--shadow-page);margin:0 auto;
    width:100%}
  /* ---- THE HUNDRED-PIXEL GUTTER DOWN THE LEFT ----
     The engine reserves it — padding-left:100px on .nego-pane.working
     .nego-doc — because in the room the fingerprint badges hang there, outside
     the text column. This page does not put them there: the design carries the
     ask inline, in .rl-asktag on the clause's own top row. So the gutter was
     holding nothing, and it was holding it asymmetrically: measured, the text
     sat 116px from the left edge of the column and 46px from the right.

     Written at four classes deep because the engine's rule is three, and this
     stylesheet is inserted BEFORE #nego-style in the head — at equal
     specificity the engine would win on order. Restores the sheet's own 36px,
     matching the Doc page's paper padding. */
  .redline-page .nego-pane.working .rl-paper{--rl-paper-pad:56px;padding-left:56px;padding-right:56px}
  @media (max-width:1023px){
    .redline-page .nego-pane.working .rl-paper{--rl-paper-pad:20px;padding-left:20px;padding-right:20px}
  }
  /* ---- THE FRONT MATTER READS LIKE A DEED ----
     Centred, with a short rule under it rather than a full-width border: a
     line all the way across reads as a table header, a 46px rule reads as the
     flourish a printed agreement carries between its title and its first
     clause. */
  /* AT THE TOP LEVEL, not under .redline-page: the Document tab draws the same
     head from the same builder (docPaperHeadHtml) and has no .redline-page
     ancestor. contract.js loads this stylesheet, so one set of rules dresses
     the front of the sheet on both screens. */
  .rl-paper-head{text-align:center;padding-bottom:0;margin-bottom:22px}
  .rl-paper-head::after{content:"";display:block;width:46px;height:1px;
    background:var(--color-doc-rule);margin:22px auto 0}
  /* ---- THE FRONT MATTER FOLLOWS THE READER'S TEXT SIZE ----
     (13 Aug 2026.) These four sizes were absolute, and until the same day they
     did not need to be anything else: the reader's choice rode in the zoom, so
     the whole sheet scaled together and a fixed 20px title scaled with it. Now
     the choice is the TYPE and the page holds its width, so anything written
     in bare pixels would have stayed put while the contract under it shrank —
     a document whose title does not follow its body is not one document.

     --doc-scale is that choice as a plain ratio, 1 at the default and 1 where
     nothing sets it, so every other surface these rules dress (a print, an
     export, the Document tab before its zoom is applied) is unchanged. The
     multipliers are each size over the workbench's own 15px base, so at the
     default this rule set computes to exactly the numbers it replaced. */
  /* 24 Sep 2026: the title and every heading ON THE PAPER read the paper's
     face (--font-doc, Source Serif 4), as the prototype draws them. Before,
     the title named --font-heading and a clause heading (an h4) took the
     shell's heading rule, so the sheet mixed two faces once they differed. A
     contract's own design still wins: those rules name their family with
     !important and a wider scope. */
  .rl-paper :is(h1,h2,h3,h4,h5,h6){font-family:var(--font-doc)}
  .rl-paper-title{margin:10px 0 0;font-family:var(--font-doc);
    font-size:calc(20px * var(--doc-scale,1));font-weight:var(--w-strong);letter-spacing:-.01em;color:var(--color-doc-text)}
  .rl-paper-sub{margin:var(--s-2) 0 0;font-size:calc(13px * var(--doc-scale,1));color:var(--color-doc-muted)}
  /* The kicker above the title — the Doc page's own line, in its clothes:
     mono, uppercase, wide tracking. Rendered from the document, not invented. */
  .rl-paper-kick,.rl-paper-kick p{font-family:var(--font-body);margin:0 0 6px;font-size:calc(10px * var(--doc-scale,1));font-weight:var(--w-strong);
    text-transform:uppercase;letter-spacing:.18em;
    line-height:1.5;color:var(--color-doc-muted)}
  /* The recital — the party/key-terms paragraph between the title and clause 1.
     The Doc page prints it, so this page does too, in the workbench's own type
     scale. Read-only: the terms in it are the Doc page's to edit. */
  /* ---- THE FOOT OF THE SHEET ----
     Two ruled lines and the parties under them. Defined at the top level, not
     under .redline-page, because the Document tab and the counterparty's page
     print the same foot from the same builder (rlPaperFootHtml) and contract.js
     calls redlineLayoutCss() before it draws. */
  .rl-paper-foot{display:flex;gap:var(--s-10);margin-top:52px;padding-top:22px;
    border-top:1px solid var(--color-doc-rule)}
  .rl-sigline{flex:1;min-width:0}
  .rl-sigrule{display:block;height:36px;border-bottom:1px solid var(--color-doc-rule)}
  .rl-sigfor{display:block;margin-top:var(--s-2);font-size:calc(12px * var(--doc-scale,1));color:var(--color-doc-muted);
    overflow-wrap:anywhere}
  /* THREE OR MORE PARTIES WRAP rather than squeezing each rule to nothing —
     a signature line narrower than a signature is not a signature line. The
     gap is the same token; only the wrap and the floor are new, so a
     two-party foot measures exactly what it measured. */
  /* WHO HAS ANSWERED, on a contract with two negotiating parties. The same
     rung as the row's own second line, in the label ink, so it reads as a
     fact about the row rather than a second heading. */
  .rl-card-party{color:var(--color-neutral-600)}
  .rl-card-party:empty{display:none}
  /* COPILOT'S PREPARED ANSWER (Their round came back, 27 Sep 2026): the
     row's own rung, one line, the verdict a small word in its tone and the
     reason elided — the whole of it rides the hover and the agent's panel. */
  .rl-card-prep{display:flex;align-items:baseline;gap:6px;min-width:0;color:var(--color-neutral-600)}
  .rl-card-prep .rl-prep-v{flex:none;font-weight:var(--w-strong)}
  .rl-card-prep .rl-prep-v.is-accept{color:var(--st-green-fg)}
  .rl-card-prep .rl-prep-v.is-counter{color:var(--st-amber-fg)}
  .rl-card-prep .rl-prep-v.is-escalate{color:var(--st-ruby-fg)}
  .rl-card-prep .rl-prep-v.is-reject{color:var(--st-ruby-fg)}
  ${''/* COPILOT'S ANSWER ON THE PAPER (8 Oct 2026): dashed accent marks, no words
         (see rlPaintCopilotAnswers). Counter: its wording in a dashed box under
         theirs, the words that moved marked. Reject: a dashed line through their
         words; a whole deleted clause, a dashed frame. Accept: a dashed tick. */}
  ${''/* NUMBERED DOTS (round 9, owner picked "The Legora way"): after their words,
         Jambo's reading under a press. Ink dot; amber where his reading says look. */}
  .rl-pt{position:relative;display:inline-block;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:8px;
    background:var(--color-text);color:#fff;font:var(--w-strong) 10px/16px var(--font-body);text-align:center;vertical-align:2px;
    margin:0 2px;cursor:pointer;user-select:none;text-decoration:none;text-indent:0}
  .rl-pt.is-hot{background:var(--st-amber-fg, #B45309)}
  .rl-pt-bub{display:none;position:absolute;top:22px;left:50%;transform:translateX(-50%);width:260px;z-index:6;
    background:var(--color-text);color:#fff;font:400 12px/1.5 var(--font-body);text-align:left;white-space:normal;
    padding:8px 10px;border-radius:8px;box-shadow:0 10px 26px rgba(0,0,0,.28);cursor:default}
  .rl-pt-bub b,.nego-clause .nego-body .rl-pt-bub b{color:inherit;font-weight:var(--w-strong);margin-right:4px}
  .rl-pt-bub:before{content:"";position:absolute;top:-5px;left:50%;transform:translateX(-50%);border:5px solid transparent;border-top:0;border-bottom-color:var(--color-text)}
  .rl-pt.is-open .rl-pt-bub{display:block}
  .rl-sug-box{margin:6px 0 0;padding:2px 6px;border:1.5px dashed var(--color-accent-600);border-radius:3px;
    background:var(--color-accent-50);color:var(--accent-ink)}
  .rl-sug-box .rl-sug-new{text-decoration:underline dashed;text-underline-offset:3px;font-weight:var(--w-strong)}
  ${''/* JAMBO'S COUNTER INSIDE THE CLAUSE (owner, 18 Oct 2026): the word he would
         put in, in his dashed ink beside theirs; the word he would take out,
         struck in the same dashed ink where it stands. Nothing is filed. */}
  .rl-sug-ins{color:var(--accent-ink);background:var(--color-accent-50);border-radius:2px;
    text-decoration:underline dashed var(--color-accent-600);text-decoration-thickness:1.5px;text-underline-offset:3px}
  .rl-sug-del{text-decoration:line-through dashed var(--color-accent-600);text-decoration-thickness:2px}
  ${''/* A COUNTER THAT KEEPS PART OF THEIR ASK, AND A LAW AND SEAT THAT DISAGREE
         (owner, 18 Oct 2026): said on our row, in amber, a line each */}
  .rl-card-keeps{display:flex;flex-direction:column;gap:2px;margin-top:3px;font-size:var(--t-meta);color:var(--st-amber-fg)}
  ${''/* JAMBO'S READ ON THEIR ROW (round 2 of Jambo's journey): the verdict as a dot and a word, its first reason, and Why? as a quiet link; two lines at most */}
  /* ADVICE OR NO ADVICE (owner, 24 Oct 2026): the verdict bold with its dot on its own line, the reason under it at
     the card's full width; "No advice yet" grey with no dot; "Ask Jambo more" the last verb, at the card's right */
  .rl-card-read{display:flex;flex-direction:column;align-items:flex-start;gap:1px;margin-top:4px;font-size:var(--t-meta);line-height:1.45;color:var(--color-neutral-600)}
  .rl-card-read-v{display:inline-flex;align-items:center;gap:6px;font-weight:var(--w-strong);color:var(--color-text)}
  .rl-card-read.is-none .rl-card-read-v{color:var(--color-neutral-600)}
  .rl-card-read-v i{width:7px;height:7px;border-radius:50%;background:var(--st-gray-dot)}
  .rl-card-read.is-green .rl-card-read-v i{background:var(--st-green-dot)}
  .rl-card-read.is-amber .rl-card-read-v i{background:var(--st-amber-dot)}
  .rl-card-read.is-ruby .rl-card-read-v i{background:var(--st-ruby-dot)}
  .rl-card-read.is-steel .rl-card-read-v i{background:var(--st-steel-dot)}
  .rl-card-read-w{min-width:0;max-width:100%}
  ${''/* the playbook's verdicts keep two lines; "Worth a look" and "No advice yet" are read whole (as before) */}
  .rl-card-read:not([data-rl-row-read="look"]):not(.is-none) .rl-card-read-w{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  /* on the card it is one of the verbs (their ink, their spark mark), pushed to the right */
  .rl-card-verbs .rl-card-read-ask, .rl-card-side .rl-card-read-ask{margin-left:auto;text-decoration:none}
  .rl-card-read-ask{flex:none;appearance:none;border:0;background:none;padding:0;font:inherit;font-size:var(--t-meta);color:var(--accent-ink);text-decoration:underline;text-decoration-color:var(--color-accent-200);text-underline-offset:3px;cursor:pointer;white-space:nowrap}
  .rl-card-read-ask:hover{text-decoration-color:currentColor}
  .rl-sug-reject :is(ins,.nego-ins){text-decoration:line-through dashed var(--color-accent-600);text-decoration-thickness:2px;
    outline:1.5px dashed var(--color-accent-600);outline-offset:2px}
  .rl-sug-reject.rl-sug-whole{outline:1.5px dashed var(--color-accent-600);outline-offset:6px}
  .rl-sug-accept :is(ins,.nego-ins):last-of-type::after{content:'\\2713';display:inline-block;margin-left:4px;padding:0 3px;
    border:1.5px dashed var(--color-accent-600);border-radius:3px;color:var(--st-green-fg);background:var(--color-accent-50);text-decoration:none}
  ${''/* THE BUTTON THAT GLOWS wears the house's ONE light (LAND ON IT, owner
         18 Oct 2026: .rl-glow shares .is-landed's rule in index.html) — a
         pulse, then a steady ring until a press; still under reduced motion.
         Its own corner and ground stay. Not a band. */}
  .rl-glow{background:var(--color-accent-50);border-radius:var(--radius)}
  .rl-card-prep .rl-prep-why{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* CLICK, TYPE, SAVE (change 5): the box is the clause; the dashed outline and
     Discard · Save arrive with the first keystroke. */
  .rl-inline-box{outline:none;cursor:text}
  .rl-clause.rl-inline-typing{outline:1px dashed var(--accent-solid);outline-offset:6px;border-radius:var(--radius)}
  .rl-clause-top .rl-inline-acts{display:inline-flex;gap:var(--s-1);margin-left:auto;flex:none}
  .rl-inline-acts .ui-btn{height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);font-size:var(--t-meta)}
  .rl-paper-foot.rl-foot-many{flex-wrap:wrap;gap:var(--s-6) var(--s-8)}
  .rl-paper-foot.rl-foot-many .rl-sigline{flex:1 1 200px}
  @media (max-width:560px){ .rl-paper-foot{flex-direction:column;gap:22px} }
  .redline-page .rl-recital{margin:0 0 var(--s-4)}
  .redline-page .rl-recital p{margin:0 0 var(--s-2);font-size:var(--rl-doc-type);line-height:1.75;
    color:var(--color-text)}
  /* ---- A PAGE BANNER IS A SECTION TITLE, NOT A CLAUSE (Young ruled 23 Sep
     2026, fix 2 of seven) ----
     Drawn by rlSectionHtml above the clause it rides with, in the approved
     drawing's clothes: small spaced capitals in the paper's muted ink over a
     hairline — a place in the document, never a heading anybody edits. It
     keeps the document's own heading tag, because the Word export writes it
     as a heading and a returned file then reads the same banners again rather
     than folding their words into the clause above. So the rule is written
     twice: a document design's heading treatment scores (0,3,0) and would
     otherwise dress the banner as one more clause heading. By SCOPE. Top
     level, because the room's canvas draws it too. */
  .rl-sect{margin:var(--s-6) 0 10px;padding:0 0 4px;border-bottom:1px solid var(--color-doc-rule)}
  .rl-sect > :is(h1,h2,h3,h4,p),
  [data-doc-body] :is(.doc-surface,.rl-paper) .rl-sect > :is(h1,h2,h3,h4,p){margin:0;padding:0;
    font-family:var(--font-body);font-size:calc(11px * var(--doc-scale,1));font-weight:var(--w-strong);
    letter-spacing:.12em;text-transform:uppercase;line-height:1.5;text-align:start;
    color:var(--color-doc-muted)}
  /* ---- AND A SECOND INSET INSIDE THE FIRST ----
     .rl-clause is also .nego-clause, which carries padding:10px var(--s-3) for the
     room's hover wash. Stacked on the sheet's own padding that put every line
     of the contract another 12px in from an edge it was already clear of, and
     10px of air above and below every clause on top of the margin between
     them. The reference sets an unchanged clause flush to the sheet and pads
     only the CHANGED ones — p-3, the frame that says something is on the table
     — which is what these two rules restore. */
  /* ---- THE BOX IS THE SAME WHETHER OR NOT ANYTHING IS ON THE TABLE ----
     (owner-asked, 19 Aug 2026.) A redlined clause used to gain 14px of
     padding and a 3px rule that an unmarked clause did not have, so the
     moment a change landed the wording slid 14px right and the Edit pill —
     which hangs off the clause's own edge — jumped 17px left. Measured, both
     ways. Every clause reserves the SAME right-hand gutter now, and the rule
     is simply transparent where there is nothing to mark: the mark appears
     and disappears, the geometry never moves. The vertical air stays on the
     marked clause alone, because that is what it was for — the frame that
     says something is on the table — and it moves nothing sideways. */
  .redline-page .rl-clause{margin:0 0 var(--s-4);padding:0}
  .redline-page .rl-clause-h{margin:0 0 5px;font-size:var(--rl-doc-type);font-weight:var(--w-title);
    letter-spacing:.02em;padding-right:calc(var(--rl-pill-reserve,78px) * var(--doc-scale,1))}
  /* ---- THE CANVAS READS LIKE THE DOC PAGE ----
     One declaration for the whole document canvas — clause bodies, marked
     lines, the recital — set from --rl-doc-type so the wording is the same
     size on both tabs (the seamlessness this scale exists for). The routing
     rows carry no wording and no scale of their own (see the token note at
     the top of this sheet). Declared on the page rather than in :root so it
     cannot leak.

     The editor is named here for the same reason it is named beside .nego-body
     in the room's rules above: it IS the clause body while it is open, and a
     writer whose wording changes size the moment they start typing is being
     shown a different document from the one they are editing. */
  .redline-page .rl-clause-p,
  .redline-page .rl-doc .nego-body,
  .redline-page .rl-doc .nego-editing,
  .redline-page .rl-doc .rl-line{margin:0;font-size:var(--rl-doc-type);line-height:1.75;color:var(--color-text)}
  ${''/* ---- A REDLINED CLAUSE IS SPACED LIKE EVERY OTHER CLAUSE (Young
         reported it 15 Sep 2026: "when you press inside a clause with
         redlines, the paragraphs slightly separate from each other when they
         should not move at all") ----
         MEASURED on one paper, two clauses: an untouched clause's paragraphs
         sat 9px apart (.nego-clause .nego-body>*, the body rhythm every block
         in this product takes) and a redlined one's sat at 0, because the ops
         renderer's own .rl-line was swept into the line above with the
         CONTAINERS. So a redlined clause was already drawn tighter than the
         wording around it; and the moment the reader pressed into it the
         typing box drew its blocks as ordinary paragraphs, the 9px came back
         and everything below the caret dropped — 9px for the paragraph under
         the press, 18px for the one under that.
         THE GAP IS THE BODY'S, NOT A NUMBER OF ITS OWN: the same 9px and the
         same last-child 0, so the clause reads the same before the press, in
         the press and after it, and the same as its neighbours. Written after
         the line above at one class more, because that line has to keep saying
         margin:0 for the containers it also names. */}
  ${''/* LONGHAND, AND THE REASON IS MEASURED: a margin SHORTHAND states four
         values whether or not you meant them, and the left one is the
         sub-bullet's own step — clause-editor-verify 26j went from a sub-bullet
         indented past its sibling to the two at the same 112px the moment this
         was written as a shorthand. The rule this file already paid for once,
         on the typing box's own inset. */}
  .redline-page .rl-doc .rl-clause .rl-line{margin-top:0;margin-bottom:9px}
  .redline-page .rl-doc .rl-clause .rl-line:last-child{margin-bottom:0}
  /* ---- A WRAPPED LIMB HANGS UNDER ITS OWN FIRST WORD ----
     (owner-asked 16 Aug 2026: "the words when wrap texted the should not go to
     the same line as the bullet point. The should be indentation on the wrapped
     sentence or word as well so that the words in the first and second line are
     on the same vertical line.")

     THE INDENT WAS ALREADY BEING COMPUTED AND NOTHING WAS DRAWING IT.
     redlineOpsBlocksHtml has always split the opening marker off every line —
     "7.1", "(b)", "•" — and stamped the line rl-hang for exactly this; see
     RL_MARKER in js/redline.js, whose own comment says the marker sits "in the
     hanging indent's gutter". The rule that acts on it was scoped to
     .nego-redline, which is the room's class and not this page's, so on the
     redline page every wrapped sub-clause ran back to the margin and sat under
     its own number. The class was on the element the whole time.

     The measure is in em, so it follows the reader's document type with the
     wording rather than drifting away from it at either end of the stepper. */
  .redline-page .rl-doc .rl-hang{padding-left:2.6em;text-indent:-2.6em}
  /* And in the clause panel, which renders the same builder's output at its own
     size. Same measure, its own scale. */
  .hb-cv-deal .rl-cp-src .rl-hang,.redline-page .rl-cp-src .rl-hang{padding-left:2.6em;text-indent:-2.6em}
  /* ---- AND THE MARKER FILLS THE MEASURE, SO FIRST LINE AND WRAPS AGREE ----
     (owner-reported 16 Aug 2026, off a screenshot of a bulleted sub-clause:
     "specifications and provided needs to start at the same line as
     manufacture. It should be built how a proper professional contract would
     align.")
     The hang was half the geometry. It set where the WRAPS start (2.6em) and
     let the FIRST line's wording start wherever the marker's own width put it —
     so after a narrow "•" the wording began around 0.8em while its wraps sat at
     2.6em, and the wrapped lines read as indented past their own first word.
     The marker is an inline-block the full width of the hanging measure now:
     the bullet or number sits at the left edge of the gutter and the wording
     starts at the tab stop on EVERY line. min-width rather than width so a wide
     citation is never clipped, and text-indent:0 because an inline-block is a
     block container that would otherwise inherit the line's -2.6em into its own
     first line. Same rule in the panel's copy — one geometry, both homes. */
  .redline-page .rl-doc .rl-hang .rl-marker,
  .hb-cv-deal .rl-cp-src .rl-hang .rl-marker,.redline-page .rl-cp-src .rl-hang .rl-marker{display:inline-block;min-width:2.6em;text-indent:0}
  /* ---- AND A SUB-BULLET SITS UNDER ITS PARENT (owner-reported 2 Sep 2026) ----
     "the dented bullet point ... does not stick". The depth arrives as the
     marker glyph itself — the ladder richToText projects, read back by
     redlineMarkerDepth — so this is the whole of the drawing: one gutter of
     margin per level, on TOP of the hang the line already has, so the marker
     stays in its own gutter and the wording keeps its tab stop. margin, never
     padding, because padding-left is what the hang itself uses and adding to it
     would pull the marker out of the gutter with the wording. */
  /* ---- THE STEPS A LINE CAN SIT AT ----
     ONE vocabulary for one fact, whoever wrote it down: the level class is
     emitted by the Word reader where the FILE stated an indent, and by the
     gutter walk where the MARKER is all there is. Two names for one step is
     how they come to disagree about how wide a step is. */
    .redline-page .rl-doc .hati-lv-1,.hb-cv-deal .rl-cp-src .hati-lv-1,.redline-page .rl-cp-src .hati-lv-1{margin-left:2.6em;}
    .redline-page .rl-doc .hati-lv-2,.hb-cv-deal .rl-cp-src .hati-lv-2,.redline-page .rl-cp-src .hati-lv-2{margin-left:5.2em;}
    .redline-page .rl-doc .hati-lv-3,.hb-cv-deal .rl-cp-src .hati-lv-3,.redline-page .rl-cp-src .hati-lv-3{margin-left:7.8em;}
  /* A label directly above its value — the file said no space after it. */
    .redline-page .rl-doc .hati-tight,.hb-cv-deal .rl-cp-src .hati-tight,.redline-page .rl-cp-src .hati-tight{margin-bottom:0;}
  /* ---- HOME'S PAPER HANGS ITS LIMBS AS THE EDITOR DOES (owner, 13 Nov 2026: "the paper is not respecting
     the design or form from the editor page") ----
     The gutter and the steps above were written for the Negotiate page and the clause editor
     (.redline-page .rl-doc). Home's paper draws the SAME builder's output (redlineDocHtml, read-only: Redline,
     Clean and Their view) inside .ig-redpaper, which is neither, so a clause redlined with (a) (b) (c) limbs sat
     indented in the editor and flush against the margin on the paper it was saved to. The classes were on the
     lines the whole time; these are the same measures, stated for that paper. The step is written one class
     heavier than the body rhythm (.nego-clause .nego-body>*, a margin shorthand in ANOTHER sheet, which may be
     mounted after this one), so its margin stands by weight and not by order. */
  .ig-redpaper .rl-hang{padding-left:2.6em;text-indent:-2.6em}
  .ig-redpaper .rl-hang .rl-marker{display:inline-block;min-width:2.6em;text-indent:0}
    .ig-redpaper.nego-onpaper .hati-lv-1{margin-left:2.6em;}
    .ig-redpaper.nego-onpaper .hati-lv-2{margin-left:5.2em;}
    .ig-redpaper.nego-onpaper .hati-lv-3{margin-left:7.8em;}
    .ig-redpaper.nego-onpaper .hati-tight{margin-bottom:0;}
  /* Where the page ended. A rule and air on screen; a real break in print and
     in anything that paginates. */
    .redline-page .rl-doc .hati-pb,.hb-cv-deal .rl-cp-src .hati-pb,.redline-page .rl-cp-src .hati-pb{margin:1.6em 0;border-top:1px solid var(--color-doc-rule,rgba(0,0,0,.14));
    break-before:page;page-break-before:always;}
  /* A contents row: the entry at the left, its page number at the right wall. */
    .redline-page .rl-doc .hati-toc,.hb-cv-deal .rl-cp-src .hati-toc,.redline-page .rl-cp-src .hati-toc{overflow:hidden;}
    .redline-page .rl-doc .hati-toc-n,.hb-cv-deal .rl-cp-src .hati-toc-n,.redline-page .rl-cp-src .hati-toc-n{float:right;padding-left:1.2em;}
  /* A real list gets the same shape from the browser, but only if it is allowed
     its gutter: the sheet's reset leaves ul/ol at the user-agent padding on
     some surfaces and at zero on others, and at zero the marker sits ON the
     first word. Stated once, here, for both. */
  .redline-page .rl-doc .nego-body ul,.redline-page .rl-doc .nego-body ol,
  .hb-cv-deal .rl-cp-src ul,.redline-page .rl-cp-src ul,.hb-cv-deal .rl-cp-src ol,.redline-page .rl-cp-src ol{
    margin:0 0 .5em;padding-left:2.1em;list-style-position:outside}
  /* ---- AND THE MARKER ITSELF, WHICH NOTHING RESTORED ----
     OWNER-REPORTED 28 Aug 2026: "bullet points does not give you the bullet
     point it just pushes you inwards." MEASURED: the compiled Tailwind blob's
     preflight sets list-style none on ol and ul, with no margin and no
     padding, so every
     list in the product is markerless by default. The rule above gave the
     gutter back and never the marker, so a real <ul><li> drew as an indent —
     the press worked and looked as though it had not. THE LIST ITSELF WAS
     ALWAYS WELL FORMED — execCommand writes a list inside the paragraph, which
     is invalid, and the parser closes the paragraph when the body is re-read —
     so this one declaration is the whole of the fault.
     WRITTEN IN HaTi'S OWN SHEET, never the blob, which is generated and drops
     the change on the next build (the font-600 lesson). */
  .redline-page .rl-doc .nego-body ul,.hb-cv-deal .rl-cp-src ul,.redline-page .rl-cp-src ul{list-style-type:disc}
  .redline-page .rl-doc .nego-body ul ul,.hb-cv-deal .rl-cp-src ul ul,.redline-page .rl-cp-src ul ul{list-style-type:circle}
  .redline-page .rl-doc .nego-body ol,.hb-cv-deal .rl-cp-src ol,.redline-page .rl-cp-src ol{list-style-type:decimal}
  .redline-page .rl-doc .nego-body ol ol,.hb-cv-deal .rl-cp-src ol ol,.redline-page .rl-cp-src ol ol{list-style-type:lower-alpha}
  .redline-page .rl-doc .nego-body li,.hb-cv-deal .rl-cp-src li,.redline-page .rl-cp-src li{margin:0 0 .3em}
  /* the sheet keeps its auto margins — margin:0 here beat the centring rule
     (three classes to two) and pinned the paper to the left of the column */
  .redline-page .rl-doc .nego-doc{margin:0 auto;font-size:var(--rl-doc-type);line-height:1.75;color:var(--color-text)}
  .redline-page .rl-clause-p{margin:0}
  .redline-page .rl-propose{margin-top:7px;border:0;background:none;padding:0;cursor:pointer;
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--accent-ink-700)}
  .redline-page .rl-propose:hover{text-decoration:underline}
  /* ---- A REDLINED CLAUSE IS MARKED IN THE MARGIN, NOT WASHED ----
     (owner-asked 16 Aug 2026: "keep the contract page white but add a thin
     redline on the right of the clause to signal a clause that has been
     redlined".) It used to be an amber tint with an amber frame, and on a
     document where most clauses are under negotiation that is most of the page
     tinted — the marker stops marking anything. A rule in the margin says the
     same thing and costs the wording nothing: the page reads as paper again,
     and the clauses that have been argued over are countable down the right
     edge without reading a word. Red, because that is what a redline is called.

     The padding is KEPT so the wording does not shift when a clause gains or
     loses its first change; only the fill and the frame go. */
  /* ---- AND THE MARK GOES IN THE MARGIN, NOT IN THE TEXT COLUMN ----
     The rule was a border on the clause, and a border takes width: a marked
     clause was 17px narrower and 14px further in than an unmarked one, so
     the first change on a clause slid its wording right and its Edit pill
     left. Measured both ways, 19 Aug 2026, and reported by the owner.

     It is a bar in the SHEET'S OWN MARGIN now — outside the text column, in
     the white the page already has — so a clause has exactly the same box
     whether or not anything is on the table, and the mark costs the wording
     nothing. Which is what "marked in the margin" said all along. */
  .redline-page .rl-clause.is-changed{background:none;border:0;border-radius:0;padding:0}
  /* ---- THE CHANGE BAR SITS IN THE LEFT MARGIN, AS WORD DRAWS IT (D-7,
     owner-asked 11 Sep 2026: "move the redline vertical makers to the left
     hand side just like microsoft word"). The sheet's gutter is 56px on both
     sides, so the bar has the same room on the left; the pencil and the lock
     monogram sit at the right and are untouched. */
  .redline-page .rl-clause.is-changed::after{content:'';position:absolute;
    top:0;bottom:0;left:-18px;width:3px;border-radius:0;background:var(--danger)}
  /* ---- THE NOTE MARKS (Young asked 11 Sep 2026) ----
     A numbered marker in the sheet's left gutter beside the clause an open
     note is pinned to, and a light wash on the words. The rooms' own colours:
     the accent for internal, amber for external. Hollow where the words are
     no longer in the clause. Furniture: it does not scale with the reader's
     text size, and it never reaches the record (painted after every paint,
     never inside the typing box). Both seats draw it. */
  /* ---- ON THE EDGE, BUT INSIDE THE PAPER (Young ruled 15 Sep 2026: "The
     comments numbers should be on the edge but inside the contract page") ----
     It was a flat -48px, which is inside a 56px gutter and OUTSIDE every other
     one this page sets: the working pane drops to 20px under 1023px and the
     sheet itself to 30 and 26 further down, so the markers stood in the grey
     beside the contract exactly as reported. The offset is the PAPER'S OWN
     padding now — declared beside each of those four declarations as
     --rl-paper-pad — so the marker is flush inside the sheet at every rung by
     construction rather than at one of them by arithmetic. */
  .rl-clause .rl-note-mk{position:absolute;left:calc(2px - var(--rl-paper-pad,56px));width:18px;height:18px;padding:0;margin:0;
    box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;
    /* ---- THE NUMBER IS DARK AND THE RING IS LIGHT (the same ruling) ----
       A filled disc with a white number is the loudest mark this page draws,
       and it is furniture about a note rather than anything in the agreement.
       The rooms' own colours are kept; what swaps is which of the pair fills
       and which writes. */
    border-radius:50%;border:1.5px solid var(--accent-fill);background:var(--st-steel-bg);color:var(--accent-ink);
    /* LONGHANDS WITH FALLBACKS, NEVER THE font SHORTHAND (Young, 11 Sep 2026:
       "the number is outside the edges of the circle"). MEASURED: the shorthand
       font:var(--w-title) 10px/16px var(--n-font-ui) is thrown away whole
       wherever one of its tokens is not defined — the clause editor's paper
       does not sit under the element that defines --n-font-ui — and every
       longhand then INHERITS the paper's 15px/1.75, which is a 26px line in an
       18px disc. A guard that is always false, in its CSS costume. */
    font-family:var(--n-font-ui,var(--font-body,system-ui,sans-serif));font-size:10px;line-height:1;
    font-weight:var(--w-title,700);text-align:center;cursor:pointer;z-index:2}
  .rl-clause .rl-note-mk.out{background:var(--st-amber-bg);color:var(--st-amber-fg);border-color:var(--st-amber-fg)}
  .rl-clause .rl-note-mk.is-gone{background:var(--n-paper);color:var(--n-ink-soft);border-color:var(--n-ink-soft)}
  .rl-clause .rl-note-mk:hover,.rl-clause .rl-note-mk:focus-visible{filter:brightness(1.08)}
  .rl-note-hl{background:color-mix(in srgb,var(--accent-solid) 14%,transparent);
    box-shadow:inset 0 -1.5px 0 var(--accent-fill)}
  .rl-note-hl.out{background:color-mix(in srgb,var(--st-amber-fg) 16%,transparent);
    box-shadow:inset 0 -1.5px 0 var(--st-amber-fg)}
  /* ---- WHERE "EDIT" LANDS YOU ----
     Pressing Edit on a card scrolls the document to that clause, and the clause
     has to say so when it arrives — a page that silently jumps has moved the
     reader somewhere without telling them which line to look at. The ring
     fades; the clause underneath it is untouched.

     ---- rl-arrived, AND NEVER rl-jump AGAIN ----
     This class used to be called rl-jump, which is ALSO the class on the
     contract picker in the toolbar (#rl-contract-jump). Its dress is a
     select's dress — max-width:calc(220px + 9ch), overflow:hidden,
     white-space:nowrap, 11px mono — and the rule was written as two classes,
     so it matched the CLAUSE just as happily as the select.

     What that did, reported from the field with a screenshot: press Edit on a
     Tracked Changes card and the clause you land on collapses to 285px inside
     a 626px sheet, its heading clipped mid-word with no wrap, its wording
     jammed into a column half the width of the contract around it. Measured
     on the real page, not inferred: max-width 285.307px against none on
     every other clause. It stuck, too — the class is only removed to restart
     the animation, so the clause stayed shrunk until the next repaint.

     It could not be found from the clause's own rules, because there is
     nothing wrong with them. Two unrelated parts of the page simply asked for
     the same word. Naming this one for what it means — the clause you have
     ARRIVED at — is what stops the next one. */
  .redline-page .rl-clause.rl-arrived{animation:rlJump 1.6s ease 1}
  @keyframes rlJump{
    0%{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent-solid) 55%,transparent)}
    70%{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent-solid) 30%,transparent)}
    100%{box-shadow:0 0 0 3px transparent}
  }
  @media (prefers-reduced-motion:reduce){ .redline-page .rl-clause.rl-arrived{animation:none;
    box-shadow:0 0 0 2px color-mix(in srgb,var(--accent-solid) 45%,transparent)} }
  /* ---- WHO TOUCHED THIS WORDING ----
     Every marked span in the document carries a title naming the last hand on
     that edit. The cursor says the tooltip is there; without it a title is a
     thing you find by accident. */
  .redline-page .rl-doc ins[title],.redline-page .rl-doc del[title],
  .redline-page .rl-doc .nego-ins[title],.redline-page .rl-doc .nego-del[title]{cursor:help}
  /* ---- A CLAUSE THAT IS NOT IN THE AGREEMENT YET ----
     Washed green rather than amber, because it is a different KIND of ask: the
     amber frame says "this wording is under argument", and this says "this
     wording is not in the contract at all yet". A reader scrolling the document
     has to be able to tell the two apart without reading the tag. */
  ${''/* AND ON 15 SEP 2026 THE WASH WENT (Young ruled it, ringing the empty
         space in a screenshot: "what I want taken off is not the teal
         highlight but the green block covering the entire space of the clause
         block which covers even the empty space").

         THE WASH WAS A BLOCK and the marks are WORDS. It filled the whole
         rectangle - the gap to the right of the heading, the tail of the last
         line, every blank the wording did not reach - so the loudest green on
         the page was painted over nothing at all, and it sat there in a second
         green beside the teal the words themselves carry.

         WHAT SAYS IT INSTEAD is already on the clause and says it on the
         WORDS: every run of an inserted clause is underlined and inked in the
         workspace accent (rl-us, the 14 Sep ruling), the heading carries its
         round chip, and the changed-clause bar stands in the margin. The
         border-color goes with the fill: it was the wash's own edge, and an
         edge with nothing inside it is a third mark for a fact already made
         twice. The class STAYS - it is what the two renderers stamp and what
         the reading below keys on. */}
  .redline-page .rl-clause-top{position:relative;display:flex;align-items:center;justify-content:flex-start;gap:8px;flex-wrap:wrap}
  
  .redline-page .rl-clause-top:has(.rl-rung) .rl-clause-h{padding-right:0}
  ${''/* AND THE DONE PENCIL NO LONGER RELEASES IT (15 Sep 2026). This line
         was right while Done sat in the FLOW: the pencil took its own width
         there, so the heading's reserve beside it would have been the gutter
         counted twice. Now Done is pinned in the same box every other face of
         this control uses, so the reserve is held open whether the pencil is
         resting, hovered, locked or saying Done - and the heading cannot move
         when the face changes. The rule is gone rather than zeroed: a
         declaration that sets a value back to what it already is reads as a
         rule doing something. */}
  /* ---- THE GREEN EDIT PILL (owner-asked, 16 Aug 2026) ----
     Top right of every clause, always drawn, in the emerald this page already
     wears for "your redlines travel on this colour". margin-left:auto rather
     than relying on the row's space-between: a headingless clause — the
     fallback for an upload that arrived as a wall of paragraphs — leaves the
     pill as the row's only child, and space-between would park it on the LEFT,
     which is the one place it was asked not to be.

     IT IS THE SHEET'S FURNITURE, so it follows the sheet's type — the reading
     .rl-asktag already takes (and the retired tool row took before it), and
     the third report of one fault
     (13 and 15 Aug 2026) is enough to apply it without waiting for a fourth.
     And it is CUT FROM THE SELECTION with the rest of the furniture (see
     _NEGO_SEL_CHROME): a drag from above the first word to below the last must
     not sweep the word "Edit" into the passage Jambo is asked about. */
  ${''/* It wore the nav's own dark fill from 16 to 20 Aug 2026; the icon-only
     dress below replaced it on the owner's ask. */}
  /* ---- AND IT IS PINNED, NOT CARRIED ----
     Out of the heading's flex row and onto the clause's own box, at a fixed
     offset from the gutter above. Equal boxes alone would have aligned it;
     pinning it means no marker invented later — the linked-clause outline,
     the new-clause tint, whatever comes next — can move it either. The
     heading reserves the width (see .rl-clause-h) so no title can run under
     it. The offset is measured from the padding box, so right:0 lands the
     pill on the text column's own right edge — where it has always appeared
     on an unmarked clause, and now on every clause. */
  ${''/* ICON-ONLY SINCE 20 Aug 2026 (owner-asked): the pencil glyph in the
     workspace ACCENT on a transparent face — not too dark, still visible,
     and never neutral grey (the furniture lesson, learned three times).
     Hover puts a light accent tint behind it and deepens the ink. The nav-bg
     fill and the word are retired from the paper; the word survives as
     aria-label and title. */}
  ${''/* ---- IT COMES OUT ON HOVER, AND IT IS GREY (owner-asked 26 Aug 2026:
         "you should only see the highlighted edit button when you hover over a
         respective clause. And the edit symbol should be in a visible grey
         font") ----
         THIS REVERSES TWO RECORDED DECISIONS AND BOTH ARE NAMED RATHER THAN
         QUIETLY DROPPED. It was ALWAYS DRAWN on the reasoning that a door you
         cannot see is a door nobody finds — the argument this page already
         makes against the hover-only selection route. And it was the workspace
         ACCENT on the reasoning that a neutral-grey control reads as furniture,
         which this product has learned three separate times. The owner has
         seen both in place and ruled the other way, and the reference column
         agrees on the first half: its own pencil is hover-only too.

         THE GREY IS --color-neutral-600, the label shade every caption in the
         product already wears, because it is the one step in this ramp that is
         a TYPE token and has an answer in both themes. Never neutral-400,
         which fails AA in both and is recorded as a border shade.

         THREE THINGS KEEP IT ON SCREEN, and each closes a way of losing it:
         a keyboard reader tabbing to it, its own panel being OPEN (or the
         control that opened the panel vanishes the moment the mouse leaves),
         and a device with no hover at all — where hover-only would make it
         permanently unreachable rather than merely quiet. */}
  .redline-page .rl-cp-pill{position:absolute;right:0;top:0;z-index:2;flex:none;
    display:inline-flex;align-items:center;justify-content:center;opacity:0;
    border:1px solid transparent;background:transparent;color:var(--color-neutral-600);
    border-radius:var(--radius);padding:calc(3px * var(--doc-scale,1)) calc(4px * var(--doc-scale,1));
    font:inherit;font-size:calc(11px * var(--doc-scale,1));font-weight:var(--w-title);line-height:1;
    cursor:pointer;white-space:nowrap;-webkit-user-select:none;user-select:none;
    transition:background var(--dur-1),color var(--dur-1)}
  .redline-page .rl-cp-pill svg{width:calc(15px * var(--doc-scale,1));height:calc(15px * var(--doc-scale,1));display:block}
  .redline-page .rl-clause:hover .rl-cp-pill,
  .redline-page .rl-front:hover .rl-cp-pill,
  .redline-page .rl-cp-pill:focus-visible,
  .redline-page .rl-cp-pill[aria-expanded="true"]{opacity:1}
  @media (hover:none){ .redline-page .rl-cp-pill{opacity:1} }
  .redline-page .rl-cp-pill:hover{background:var(--color-accent-100,#ccfbf1);
    color:var(--color-accent-800,#115e59)}
  .redline-page .rl-cp-pill:focus-visible{outline:2px solid var(--accent-solid);outline-offset:1px}
  /* ---- AND WHERE A COLLEAGUE HOLDS THE CLAUSE, THE SLOT SAYS SO ----
     (Young asked 10 Sep 2026.) It takes the pencil's own corner because that
     is where the reader is reaching, and it is NOT a button: nothing here can
     be pressed, and a control drawn dead is how a reader comes to blame
     themselves. Not pinned, unlike the pencil — a monogram and a sentence are
     wider than a glyph and the heading reserves only the glyph's width, so it
     sits in the row and lets the heading give up what it needs. margin-left
     auto rather than the row's space-between, for the pencil's own recorded
     reason: a headingless clause leaves this as the row's only child.

     ALWAYS VISIBLE, unlike the pencil, and the sheet is where that difference
     lives so the builder does not have to know about it. It is a fact rather
     than a control, so there is nothing to focus and a hover-only fact is one
     a keyboard reader never meets; and it draws on one clause for two minutes,
     which is what stops it becoming the furniture the hover rule was written
     against.

     IT FOLLOWS THE SHEET'S TYPE, like every other piece of furniture on this
     paper, and takes the label shade rather than amber: amber on this page
     means work waiting on the reader, and a colleague typing is neither work
     nor theirs. */
  .redline-page .rl-cp-lock{margin-left:auto;flex:none;display:inline-flex;align-items:center;
    gap:calc(5px * var(--doc-scale,1));color:var(--color-neutral-600);
    font:inherit;font-size:calc(11px * var(--doc-scale,1));line-height:1;
    white-space:nowrap;-webkit-user-select:none;user-select:none}
  .redline-page .rl-cp-lock-mono{display:inline-flex;align-items:center;justify-content:center;
    width:calc(18px * var(--doc-scale,1));height:calc(18px * var(--doc-scale,1));
    border-radius:9999px;background:transparent;border:1px solid var(--rule-strong);
    color:var(--color-neutral-600);font-size:calc(9px * var(--doc-scale,1));
    font-weight:var(--w-title);letter-spacing:.02em;flex:none}
  .redline-page .rl-cp-lock-say{font-weight:var(--w-body,400)}
  ${''/* ---- THE WAY FORWARD, IN THE SAME CORNER (idea 12, 4 Oct 2026) ----
       The one pressable thing beside the sign, and it is deliberately the
       quietest button on the paper: a text button at the sign's own size, in
       the accent ink so it reads as a way forward rather than as a warning.
       It does not open the clause — it tells somebody you want it — so it
       takes none of the pencil's clothes. Asked, it becomes a word. */}
  .redline-page .rl-cp-lock-ask{background:none;border:0;padding:0 0 0 calc(2px * var(--doc-scale,1));
    font:inherit;font-size:inherit;font-weight:var(--w-label,500);color:var(--accent-ink-700);
    cursor:pointer;text-decoration:underline;text-underline-offset:2px}
  .redline-page .rl-cp-lock-ask:hover{text-decoration-thickness:2px}
  .redline-page .rl-cp-lock-asked{font-weight:var(--w-label,500);color:var(--color-neutral-500)}
  ${''/* The heading reserves the PENCIL's width; where the lock is drawn
       instead there is no pinned control to reserve for, and the reserved
       padding would only push the heading's own words into a needless second
       line. One rule, on the row that knows which of the two it holds. */}
  .redline-page .rl-clause-top:has(.rl-cp-lock) .rl-clause-h{padding-right:0}
  ${''/* ---- AND THE THREE OTHER DOORS WEAR THE SAME MONOGRAM (Young, 10 Sep
       2026) ---- The card's Edit, the sparkle on a tracked change and the
       clause panel's Copilot button cannot become the sign the way the pencil
       does: two of them sit in a verb column whose width every row in this
       list shares, and the third is one glyph wide. So they keep their size,
       go dead, and swap the mark that says Copilot for the mark that says
       held. THE WHOLE SENTENCE IS ON THE HOVER, and on aria-label, because a
       monogram is a glance and two colleagues can share one.

       IT DOES NOT SCALE WITH THE PAPER. The pencil is furniture ON the sheet
       and follows the reader's document size; these three are furniture on the
       CHANGE COLUMN, which is plain px and does not move — the rule this page
       has now learned four times. */}
  .redline-page .rl-lock-mono{display:inline-flex;align-items:center;justify-content:center;
    width:16px;height:16px;border-radius:9999px;background:transparent;border:1px solid var(--rule-strong);
    color:var(--color-quiet);font-size:9px;font-weight:var(--w-title);
    letter-spacing:.02em;flex:none}
  ${''/* NOT OPACITY ALONE. An opacity is not an ink — this rulebook's own rule,
       paid for once on .text-ink/40 — and a control the reader most needs to
       read is the one telling them why nothing is happening. The INK is the
       label shade, which has an answer in both themes, and the disabled attribute is what
       actually refuses the press. */}
  .redline-page button.is-locked{color:var(--color-neutral-600);cursor:default;
    background:transparent;box-shadow:none}
  .redline-page button.is-locked:hover{background:transparent}
  /* Every clause's panel body is in the panel already; opening flips which one
     is on. ONE AT A TIME — the same single-value rule as the card pop-out and
     the ask reveal — so the panel can never show two clauses at once, and
     opening costs a class flip rather than a repaint. */
  .redline-page #rl-cp-body .rl-cp-src{display:none}
  .redline-page #rl-cp-body .rl-cp-src.is-on{display:block}
  /* ---- AND THE TAG FOLLOWS THE READER'S TEXT SIZE TOO ----
     (Owner-reported, 13 Aug 2026: "the clause number pill ... do not
     proportionally shrink and expand with the page, both in owner and
     counterparty side.")

     This is the SECOND HALF of the 13 Aug front-matter fix, and it was missed
     for exactly the reason that fix records: until the reader's choice moved
     out of the zoom, everything on the sheet scaled together and a bare 10.5px
     tag was fine. Afterwards the fit still carried the tag (drag the divider
     and it grows), so it LOOKED handled — the fault only shows on the type
     stepper, where measurement said the pill rendered at an identical
     178.6 x 35.6 at 8px, 15px and 20px while the contract's own words went from
     38.6px tall to 241.3px. At the new floor of 8 the label on a clause was
     bigger than the clause.

     --doc-scale is the same ratio the title, the kicker and the parties at the
     foot already read, 1 wherever nothing sets it — so the print, the export
     and any screen that draws this tag without a stepper are all unchanged. */
  /* ---- "N NOT SENT" (OI-9) ----
     One line and it never wraps: the count and the button are flex:none, the
     middle phrase is the only thing allowed to give and it ellipsises. Measured
     at a 300px column — the narrowest the resizer allows — where it holds one
     line at 41px. */
  ${''/* flex-basis:100%: the band lives inside the head, and since the head
     became one line (Option 1, 16 Aug 2026) a flex item without a basis
     would try to share the caption's line. The band always takes a whole
     line of its own. */}
  ${''/* ---- A THIRD SHORTER (owner-asked 23 Aug 2026, off a screenshot) ----
         MEASURED before it was touched: 50px — a 30px button with 9px of
         padding above and below it and a 1px border each side. The BUTTON was
         what set that height, so trimming the padding alone could not have
         bought a third; it is 22px now against 4px of padding, which measures
         32 and is 36% off. The type comes down one rung with it (14 to 13), or
         a 14px sentence in a 32px band sits with 2px of air above and below
         and reads as clipped rather than as compact.
         WHAT IS NOT TOUCHED: the amber, the border, the wording, the dot and
         the 12px gap to the cards below — this is a height, not a redesign, and
         the band still has to read as the one warning on the column. */}
  .redline-page .rl-unsent{display:flex;flex-basis:100%;align-items:center;gap:9px;
    margin:0 0 var(--s-3);padding:var(--s-1) var(--s-2) var(--s-1) 10px;border-radius:var(--radius);
    border:1px solid var(--st-amber-line);background:var(--st-amber-bg);white-space:nowrap;
    overflow:hidden}
  .redline-page .rl-unsent-dot{width:8px;height:8px;border-radius:var(--radius);
    background:var(--st-amber-dot);flex:none}
  .redline-page .rl-unsent-n{font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--st-amber-fg);flex:none}
  .redline-page .rl-unsent-s{font-size:var(--t-meta);color:var(--color-neutral-700);flex:1;min-width:0;
    overflow:hidden;text-overflow:ellipsis}
  ${''/* ---- THE ROUND'S TWO ACTS WEAR THE WORKSPACE ACCENT, NOT AMBER
         (owner-asked 27 Aug 2026: "green / blue depending on the mode as
         opposed to orange which is out of place") ----
         Send all was solid amber, which on this page means ONE thing — work
         waiting on you — and it is the tone the piles, the notices and the
         nav counts all use for it. A filled amber button is that signal spent
         on a control rather than on a state, and it was the loudest object in
         a column whose job is the cards.

         --accent-fill IS THE TOKEN AND IT IS NOT A COLOUR: it is accent-700,
         which is what makes white on it safe (white on accent-600 measures
         3.74:1), and it FOLLOWS THE WORKSPACE — green in the teal workspace,
         navy in the navy one — which is the whole of what the owner asked
         for. It needs no dark override: 5.47:1 teal and 11.30:1 navy, so one
         value serves both themes and there is nothing to keep in step.
         Never --accent-solid, which is the nav's own brand fill.

         ONE RULE, BOTH BUTTONS, deliberately. They are the two acts of a
         round and only ever one of them is live at a time — everything unsent
         must travel before a round can close — so a reader sees one solid
         accent button and one ghost of the same, which says "this one now,
         that one after". Dressing them separately is how they would come to
         look like two unrelated controls. */}
  .redline-page .rl-unsent-go,
  .redline-page .rl-close-go{flex:none;border:0;border-radius:var(--radius);cursor:pointer;
    background:var(--accent-fill);color:#fff;font:inherit;font-size:var(--t-meta);font-weight:var(--w-title);
    padding:0 10px;white-space:nowrap;height:22px;display:inline-flex;align-items:center}
  .redline-page .rl-unsent-go:hover:not(:disabled),
  .redline-page .rl-close-go:hover:not(:disabled){filter:brightness(1.08)}
  /* ---- A DEAD CONTROL MUST NOT LOOK ALIVE ----
     redlineSyncProxies disables a proxy whose postbox is not on the page, and
     this button had no disabled face at all: it stayed solid amber and fully
     pointing while doing nothing, which is the state that makes a reader blame
     themselves. The standing rule on this page, stated at the KPI picker:
     disabled AND dimmed AND not pointing. */
  .redline-page .rl-unsent-go:disabled,
  .redline-page .rl-close-go:disabled{opacity:.45;cursor:not-allowed;filter:none}
  .redline-page .rl-unsent-go:focus-visible,
  .redline-page .rl-close-go:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}

  /* ---- THE ASK TAG (OI-12) ----
     An outline pill with a coloured cap: the cap is whose, the glyph is where
     it stands. It is a BUTTON now — pressing it opens the change under the
     clause — so the reset of the app's button chrome is deliberate. The cap
     stretches with align-items:stretch, which is what makes it read as the
     change card's own left border rather than a dot. */
  .redline-page .rl-asktag{flex:none;display:inline-flex;align-items:stretch;
    font:inherit;font-size:calc(11px * var(--doc-scale,1));
    font-weight:var(--w-strong);letter-spacing:.04em;cursor:pointer;
    border-radius:var(--radius);white-space:nowrap;overflow:hidden;
    background:var(--color-surface);color:var(--color-neutral-700);
    border:1px solid var(--color-divider);
    transition:box-shadow var(--dur-1) ease,border-color var(--dur-1) ease,background var(--dur-1) ease}
  .redline-page .rl-asktag-cap{width:calc(5px * var(--doc-scale,1));flex:none}
  .redline-page .rl-cap-them{background:var(--st-amber-dot)}
  .redline-page .rl-cap-us{background:var(--color-accent)}
  .redline-page .rl-asktag-lb{display:inline-flex;align-items:center;gap:calc(5px * var(--doc-scale,1));
    padding:calc(3px * var(--doc-scale,1)) calc(9px * var(--doc-scale,1))
      calc(3px * var(--doc-scale,1)) calc(7px * var(--doc-scale,1))}
  .redline-page .rl-asktag-g{font-weight:var(--w-title);font-size:calc(12px * var(--doc-scale,1));line-height:1}
  .redline-page .rl-asktag:hover{border-color:var(--color-neutral-400)}
  .redline-page .rl-asktag:focus-visible{outline:2px solid var(--color-accent);outline-offset:1px}
  /* Open: the tag is the thing being read, and it carries its own way out. */
  .redline-page .rl-asktag.on{border-color:var(--color-neutral-500);color:var(--color-text);
    background:var(--color-neutral-100);box-shadow:0 0 0 2px rgba(38,55,74,.10)}
  .redline-page .rl-asktag-x{display:inline-flex;align-items:center;font-weight:var(--w-title);
    padding-right:calc(8px * var(--doc-scale,1));color:var(--color-neutral-500)}
  /* ---- AND WHAT IT OPENS ----
     Beside the wording, never over it and never instead of it. Quiet ground so
     the clause stays the thing being read. */
  .redline-page .rl-askrv{display:flex;gap:calc(9px * var(--doc-scale,1));
    margin:calc(9px * var(--doc-scale,1)) 0 0;padding:calc(8px * var(--doc-scale,1)) 10px
      calc(8px * var(--doc-scale,1)) 0;border-radius:var(--radius);overflow:hidden;
    background:color-mix(in srgb,var(--color-neutral-100) 70%,transparent)}
  .redline-page .rl-askrv-bar{width:3px;flex:none;border-radius:var(--radius)}
  .redline-page .rl-askrv-them .rl-askrv-bar{background:var(--st-amber-dot)}
  .redline-page .rl-askrv-us .rl-askrv-bar{background:var(--color-accent)}
  .redline-page .rl-askrv-bd{flex:1;min-width:0;padding-left:calc(9px * var(--doc-scale,1))}
  .redline-page .rl-askrv-who{display:block;font-size:calc(11px * var(--doc-scale,1));
    color:var(--color-neutral-600);margin-bottom:calc(4px * var(--doc-scale,1))}
  .redline-page .rl-askrv-who b{color:var(--color-neutral-700);font-family:var(--font-heading);letter-spacing:.02em}
  .redline-page .rl-askrv-wd{font-size:calc(13px * var(--doc-scale,1));line-height:1.6}
  .redline-page .rl-askrv-why{display:block;margin-top:calc(5px * var(--doc-scale,1));
    font-size:calc(12px * var(--doc-scale,1));color:var(--st-ruby-fg);font-style:italic}
  /* The way back out of a settled decision. It rides ON the clause, so it takes
     the sheet's own scale like every other piece of furniture there — the
     lesson of 13 and 15 Aug, applied at the point of writing this time rather
     than after a third report. */
  .redline-page .rl-askrv-act{margin-top:calc(7px * var(--doc-scale,1))}
  .redline-page .rl-askrv-reopen{font:inherit;font-family:var(--font-body);
    font-size:calc(11px * var(--doc-scale,1));font-weight:var(--w-strong);line-height:1.4;
    padding:calc(4px * var(--doc-scale,1)) calc(10px * var(--doc-scale,1));
    border:1px solid var(--color-divider);border-radius:var(--radius);
    background:var(--color-surface);color:var(--color-neutral-700);cursor:pointer;
    transition:border-color var(--dur-1),color var(--dur-1)}
  .redline-page .rl-askrv-reopen:hover{border-color:var(--color-neutral-500);color:var(--color-neutral-900)}
  .redline-page .rl-askrv-reopen:focus-visible{outline:2px solid var(--accent-solid);outline-offset:1px}
  /* A READING POSTURE IS NOT ON THE PAPER. Print and every export take the
     contract, not what somebody had open while reading it. */
  @media print{ .redline-page .rl-askrv{display:none} }

  /* the design's change cards */
  /* No padding: the cards sit straight on the page like the sheet does, and
     a little room down the right so their shadows are not clipped by the
     scroller. */
  ${''/* THE SCROLLER INSETS NOTHING (owner-asked 26 Aug 2026, matching the
         reference column) ----
         It padded the rows 16px in from each wall, so the hairline between two
         rows ran 426px of a 458px column and stopped short at both ends while
         the band headings — which cancel that padding with a negative margin —
         ran the full width. One list, ruled two different lengths. The inset
         moved ONTO THE ROW as its own padding, so the ruling is continuous and
         the words still sit 16px in. */}
  .redline-page .rl-cards{padding:0}
  /* ---- THE EMPTY COLUMN SHARES THE COLUMN'S ONE LEFT EDGE ----
     (owner-reported 10 Sep 2026: "The paragraph below the redlines should be
     aligned at the same line as the redlines to give the card balance.")

     MEASURED before it was touched: the head's caption started at x=1032 and
     this text at x=1018 — fourteen pixels out, which is 16px against 2.

     IT IS THE 26 Aug SWEEP FINISHING ITS JOB. That pass gave the head, the
     rows and the band headings ONE inset off --s-4 so the column reads as one
     ruled list, and it never reached this state — which draws only when the
     column is empty, so nobody was looking at it that day. Reading the same
     token rather than typing 16 is what keeps it true the next time that
     measure moves. BOTH empty states wear this class: the genuinely-empty one
     and the filtered-empty one, so neither can drift from the other. */
  ${''/* 10px above and below, the rows' own (.rl-band + .rl-card-d): at 6px the
         empty column's sentence sat tighter than any row it stands in for
         (the owner's list, 27 Sep 2026). */}
  .redline-page .rl-cards-empty{padding:10px var(--s-4);font-size:var(--t-meta);line-height:1.6;color:var(--color-neutral-500);
    display:flex;flex-direction:column;gap:6px}
  .redline-page .rl-cards-empty b{color:var(--color-text)}
  ${''/* ---- THE EMPTY COLUMN'S OWN TWO DOORS (Young asked 12 Sep 2026) ----
         THE CLOTHES FOLLOW THE BUILDER, and this is that rule being paid
         rather than re-learned: the Prepare redlines button is rlPrepareRowHtml
         in its SECOND home, and its first home's rule is scoped to
         .rl-more-menu, which does not reach a column. Undressed, it would have
         arrived here as a bare browser button beside a styled one.

         THE METRICS ARE SEND ALL'S, by relation and not by number: the same
         fill token, the same radius, the same label size, one rung taller
         because these two sit alone on an empty column rather than in a packed
         head row. The second button is the platform's outline face — accent
         edge, accent ink, transparent — so the pair reads as one act offered
         and one alternative, never as two commands.

         THE FILLED ONE IS THE PAGE'S ONLY FILLED CONTROL WHILE IT IS DRAWN:
         this state has no unsent changes, so Send all is not on the screen, and
         Close Round is greyed until something is settled. --accent-fill, never
         amber and never --accent-solid, which is the nav's own brand ground.

         A DEAD CONTROL MUST NOT LOOK ALIVE — the same disabled face the send
         pair carries, stated once for both buttons here. */}
  .redline-page .rl-empty-acts{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 2px}
  .redline-page .rl-empty-acts button{flex:none;border-radius:var(--radius);cursor:pointer;
    font:inherit;font-family:var(--font-heading);font-size:var(--t-body);font-weight:var(--w-label);
    padding:0 var(--pad-ctl-x);white-space:nowrap;height:var(--ctl-h);display:inline-flex;align-items:center;gap:var(--btn-gap)}
  .redline-page .rl-empty-acts button svg{width:var(--btn-ic);height:var(--btn-ic);flex:none}
  .redline-page .rl-empty-acts button[data-rl-prepare]{border:0;background:var(--accent-fill);color:#fff}
  ${''/* ---- ONE PENCIL BETWEEN THE TWO, AND IT IS ON THE RIGHT ONE ----
         Photographed before this rule existed: both buttons carried the pencil,
         because the shared builder writes one and the pencil is ALSO the
         product's own sign for "edit a clause" — so the pair read as two of the
         same act sitting side by side. The mark is dropped from the filled
         button HERE ONLY; the More menu's row keeps it, untouched, and the
         filled face is what tells the two apart. Presentation, in the second
         home, exactly as the dressing above it is. */}
  .redline-page .rl-empty-acts button[data-rl-prepare] > span[aria-hidden]:not(.ob-spin){display:none}
  .redline-page .rl-empty-acts button[data-rl-prepare]:hover:not(:disabled){filter:brightness(1.08)}
  .redline-page .rl-empty-acts .rl-empty-edit{border:1px solid var(--btn-edge);
    background:transparent;color:var(--accent-ink)}
  .redline-page .rl-empty-acts .rl-empty-edit:hover:not(:disabled){background:var(--surface-2)}
  .redline-page .rl-empty-acts button:disabled{opacity:.45;cursor:not-allowed;filter:none}
  .redline-page .rl-empty-acts button:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
  ${''/* The line under the pair explains the control it sits under — what the
         first button spends and that nothing travels — and says the paper's own
         way in is still there. Label size and the secondary ink: it is the
         quietest thing in this state, which is the SAP rung this fact earns. */}
  .redline-page .rl-empty-lead{font-size:var(--t-label);line-height:1.55;color:var(--color-neutral-600)}
  ${''/* NOTHING TO ANSWER YET (round 4 of the first-timer rounds): a paper not yet
         sent leads with Send, set to Negotiate, as the column's ONE filled
         button; Draft from our standards steps down to an outline beside it. */}
  .redline-page .rl-empty-first{margin:0 0 8px;font-size:var(--t-body);line-height:1.5;color:var(--color-text)}
  .redline-page .rl-empty-acts button.rl-empty-send{border:0;background:var(--accent-fill);color:#fff}
  .redline-page .rl-empty-acts button.rl-empty-send:hover{filter:brightness(1.08)}
  .redline-page .rl-empty-acts:has(.rl-empty-send) button[data-rl-prepare]{border:1px solid var(--btn-edge);background:transparent;color:var(--accent-ink)}
  /* ---- AN INDEX CARD, WITH A SPINE THAT SAYS WHOSE IT IS ----
     The cards were a plain bordered box each, so a column of six read as six
     identical rectangles and whose ask a change was could only be learned by
     reading. The left edge carries that now — accent for ours, amber for
     theirs, green and grey once it is settled — which is the one fact the eye
     can take without stopping. The id is a chip rather than loose bold text,
     for the same reason a reference number on any other screen is. */
  /* ---- AND IT IS A CARD, NOT A RULED BOX ----
     12px radius and a lifted shadow, matching the queue and the paper beside
     it, so the three columns read as one set of objects (Young, 10 Aug 2026).
     The spine survives the reshape at 3px on the left — it is the fastest fact
     on the card and the radius does not soften it. */
  .redline-page .rl-card{border:1px solid #e8ecf1;border-radius:var(--radius-lg);padding:var(--s-3) 14px 14px;
    margin-bottom:11px;background:var(--color-surface);cursor:pointer;
    box-shadow:0 1px 2px rgba(38,55,74,.06),0 4px 14px rgba(38,55,74,.06);
    transition:box-shadow var(--dur-2) ease,border-color var(--dur-2) ease;
    border-left:3px solid var(--accent-solid,var(--color-accent))}
  .redline-page .rl-card[data-rl-origin="them"]{border-left-color:var(--st-amber-dot)}
  .redline-page .rl-card[data-contested]{border-left-color:var(--st-ruby-dot)}
  .redline-page .rl-card:focus-visible{outline:2px solid var(--color-accent)}
  .redline-page .rl-card-top{display:flex;align-items:center;justify-content:space-between;gap:var(--s-2);margin-bottom:5px}
  .redline-page .rl-card-lead{display:inline-flex;align-items:center;gap:6px;min-width:0}
  .redline-page .rl-card-id{font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-strong);
    background:var(--color-neutral-100);color:var(--color-neutral-700);border-radius:var(--radius);
    padding:2px var(--s-2);white-space:nowrap}
  /* The round the ask belongs to, at the far right of the head — "R3" — so a
     card carried over from an earlier round says so without being opened. */
  .redline-page .rl-card-round{font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-title);
    color:var(--color-neutral-500);flex:none;margin-left:6px}
  /* ---- THE STATUS CORNER IS A WORD, NOT A PILL (owner-asked, 12 Aug 2026) ----
     It was a capsule: a tint, a border and 3px/9px of padding around 10.5px
     text. On a 285px card whose head already carries an id, a round tag and
     an open button, the capsule was one more enclosed shape in a row of
     enclosed shapes, and the thing the reader actually wanted — the WORD —
     was the smallest type on the card.

     So the fill, the border and the padding go and the word carries the
     colour on its own. It is larger and heavier than the pill's text was
     (11.5px/700 against 10.5px/600) because it no longer has a background to
     separate it from the card: weight is what does that job now.

     WHAT DOES NOT CHANGE, and each of these is load-bearing:
       · the ELEMENT, its .rl-badge class and its tone class. Half this
         product and half the test suite asks that slot where a change
         stands; it is the card's ONE status slot and it keeps its identity;
       · the four TONES and their meanings — amber = not gone yet, steel =
         in flight, green = agreed, ruby = refused or held — and the tokens
         they are painted from. Only the -bg and -line halves of each token
         stop being used here; the -fg half is the word.
     The review mark beside it keeps its box on purpose: after this change it
     is the only enclosed shape left in the row, which is what makes it read
     as a mark rather than as another status. Do not tidy it away. */
  .redline-page .rl-badge{font-size:var(--t-body);font-weight:var(--w-title);white-space:nowrap;padding:0;border:0;
    border-radius:var(--radius);background:none;line-height:1.3}
  .redline-page .rl-badge-sent{color:var(--st-steel-fg)}
  .redline-page .rl-badge-draft{color:var(--st-amber-fg)}
  .redline-page .rl-badge-ok{color:var(--st-green-fg)}
  .redline-page .rl-badge-no{color:var(--st-ruby-fg)}
  /* DARK MODE DID SOME OF THE CONTRAST WORK IN THE FILL. The four -fg tokens
     were chosen to sit on a 15% tint of their own colour; on the bare card
     surface the two darkest of them — the amber and the steel — read thin, so
     they are lifted here and only here. The light palette needs nothing: all
     four of its -fg values are already dark saturated ink on white. */
  /* ---- THE ORIGIN PILL'S RULES WENT WITH THE PILL (12 Aug 2026) ----
     .rl-origin / .rl-origin-us / .rl-origin-them and their two dark overrides
     are DELETED, not left behind: an emerald-and-indigo pair, elided by
     flex:0 1 auto so a long company name could give width back to the status
     badge. All of it described an element no renderer draws any more, and a
     stylesheet full of rules matching nothing is a stylesheet nobody can read.
     Flag any mention of those five class names as stale.

     WHAT IS NOT DELETED is the ORIGIN ITSELF: data-rl-origin on the card is
     still stamped, and the rule a few lines above — .rl-card[data-rl-origin]
     painting the left spine amber for theirs — is the channel that survives.
     The pill said whose ask it was in words; the edge says it in colour, and
     the column's own Mine / Theirs filter and the card's meta line say it in
     words twice over. */
  /* The on-behalf stamp reads as a CAUTION, not as decoration: it is the line
     that stops a card being taken as something the other side sent. */
  /* REGULAR WEIGHT, 22 Aug 2026. It was 600, and on a two-line name ("Entered
     by Wanjiru K. on behalf of Amina Wanjiru · Nordfrakt Logistik AB") that
     made a provenance note the loudest thing on the card — louder than the
     WORDING the card exists to show. The caution is carried by the amber rule
     and the tint, which is what a caution is for; bolding every word of the
     sentence as well is the third signal for one fact this file keeps warning
     about. The claim it makes is unchanged and so is its colour. */
  .redline-page .rl-card-behalf{margin-top:6px;border-left:2px solid var(--st-amber-dot);
    background:var(--st-amber-bg);border-radius:var(--radius);padding:5px 9px;
    font-size:var(--t-meta);font-weight:var(--w-body);line-height:1.5;color:var(--st-amber-fg);
    overflow-wrap:anywhere}
  .redline-page .rl-card-why{margin-top:6px;border-left:2px solid var(--color-accent);
    background:color-mix(in srgb,var(--color-accent) 6%,transparent);border-radius:var(--radius);
    padding:6px 9px;font-size:var(--t-body);line-height:1.55;color:var(--color-text);
    overflow-wrap:anywhere}
  .redline-page .rl-card-why-k{display:block;font-size:var(--t-micro);font-weight:var(--w-title);letter-spacing:.09em;
    color:var(--accent-ink);margin-bottom:2px}
  /* A caption may shout; a name may not. This one is "Achieng Otieno said". */
  .redline-page .rl-said-k{text-transform:none;letter-spacing:.01em}
  .redline-page .rl-card-meta{font-size:var(--t-meta);color:var(--color-neutral-500);line-height:1.5}
  .redline-page .rl-counterline{font-size:var(--t-label);color:var(--color-neutral-500);line-height:1.5;margin-top:2px}
  /* ---- WORK BIG, RECEIPTS SMALL (owner-asked 16 Aug 2026, Option 4) ----
     The two-line greyed preview is BACK on working cards — a card asking for
     a decision must say what is being decided — and a change that needs
     nothing shrinks to a one-line receipt instead of spending a card of
     height on finished business. See the receipt branch in
     redlineChangeCardsHtml for which is which. */
  .redline-page .rl-card-diff{font-size:var(--t-body);line-height:1.6;color:var(--color-neutral-700);
    display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
    margin-top:7px}
  .redline-page .rl-receipt{padding:9px var(--s-3)}
  .redline-page .rl-receipt-line{display:flex;align-items:center;gap:var(--s-2);min-width:0}
  .redline-page .rl-receipt-line .rl-card-lead{flex:none;min-width:0}
  .redline-page .rl-receipt-line .rl-badge{flex:none}
  ${''/* The clause takes the slack and ellipsises; margin resets because
     .rl-card-meta's own top margin was written for a stacked head. */}
  .redline-page .rl-receipt-cl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;
    text-overflow:ellipsis;margin-top:0}
  .redline-page .rl-card-verbs{margin-top:var(--s-2)}
  /* ---- OPEN, THE ROW'S ONE DOOR (16 Aug 2026) ----
     The routing row's word-button into the clause panel. It replaced the
     pop-out's &#10530; (.rl-pop-btn — stale, with the whole .rl-pop-* family
     and .rl-card-popped: the floating panel is retired and the clause panel is
     the reading surface). A word rather than a glyph, because the glyph was
     added to fix a caret nobody recognised as a control and a bare mark is the
     same fault one size up. */
  ${''/* ---- THE OPEN CONTROL WEARS THE HEAD BUTTONS' OWN EDGE (owner-asked
         11 Sep 2026: "the outline of the open are too faint. Make them similar
         to the buttons highlighted above") ----
         It sat on the hairline (--color-divider) in the secondary grey, which
         beside a row of bare words read as furniture. It takes the platform's
         own button edge and ink now — --btn-edge and --accent-ink, the two
         tokens .ui-btn reads — so it and Internal review / Share / More are
         one weight of outline by construction, and follow a navy workspace
         and the dark theme together. The open (green) state below and the
         hover are untouched; the counterparty's Open borrows this rule and
         moves with it. */}
  .redline-page .rl-open-btn{flex:none;margin-left:2px;padding:0 var(--pad-ctl-x-sm);display:inline-flex;
    align-items:center;cursor:pointer;font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);line-height:1;
    border:1px solid var(--btn-edge);border-radius:var(--radius);background:var(--color-surface);
    color:var(--accent-ink);transition:border-color var(--dur-1),color var(--dur-1),background var(--dur-1);
    height:var(--ctl-h-sm)}
  .redline-page .rl-open-btn:hover{border-color:var(--color-accent);color:var(--st-steel-fg);
    background:var(--st-steel-bg)}
  .redline-page .rl-open-btn:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
  /* ---- THE ✦ DOOR ONTO THE CLAUSE EDITOR (25 Aug 2026) ----
     It wears Open's own clothes because it stands beside Open and the two are
     one pair, and it is the ✦ ALONE because a receipt is one line: a second
     labelled button is exactly what would push it to two. Its words are on the
     hover and on its accessible name, so nothing rests on the mark. The ink is
     the accent so the pair reads as door-then-door with Jambo one
     leading, which is the order the approved journey puts them in. */
  .redline-page .rl-cp-editor-btn{flex:none;margin-left:2px;padding:0 var(--pad-ctl-x-sm);display:inline-flex;
    align-items:center;cursor:pointer;font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);line-height:1;
    border:1px solid var(--color-divider);border-radius:var(--radius);background:var(--color-surface);
    color:var(--accent-ink);transition:border-color var(--dur-1),color var(--dur-1),background var(--dur-1);height:var(--ctl-h-sm)}
  .redline-page .rl-cp-editor-btn:hover{border-color:var(--color-accent);
    color:var(--st-steel-fg);background:var(--st-steel-bg)}
  .redline-page .rl-cp-editor-btn:focus-visible{outline:2px solid var(--color-accent);
    outline-offset:2px}
  /* The head is the press target — it takes you to the clause — and says so. */
  .redline-page .rl-card-head{cursor:pointer}
  /* The strips that stay visible on the row — on-behalf, revised-by, the
     author's reason, the reviewer's note. They used to sit in .rl-card-body,
     hidden on the card and shown only by the pop-out; the pop-out is retired
     and a fact behind a control that no longer exists is a fact lost. */
  .redline-page .rl-card-info{cursor:default}

  /* Compact pills, right-aligned: each verb is only as wide as its word, so the
     card's information leads and the actions follow. flex:1 stretched them into
     a wall of colour that outweighed the change itself. */
  ${''/* ================================================================
         THE COLUMN, TO THE DESIGN (owner-asked 25 Aug 2026)
         ----------------------------------------------------------------
         Everything below is scoped to .rl-card-d — OUR seat's card — so the
         counterparty's column and the owner's preview of it keep the shapes
         above, byte for byte, as agreed. */}
  ${''/* .rl-idx-title is the INDEX BLOCK's own and is already styled where
         that block is built — restating it here would be a second rule at
         equal specificity later in the sheet, which is how two parts of one
         column come to disagree about a colour. */}
  ${''/* ---- IT IS A LABEL, NOT A SIGNPOST (owner-asked 26 Aug 2026: "Whose
         Ask should be like tracked changes as in not in full capital
         letters") ----
         It wore this product's micro-caps — 11px, uppercase, .09em — which is
         the dress reserved for a SIGNPOST OVER a list (the band headings below
         still wear it, correctly). This is a label ON one control, sitting a
         few pixels from "Tracked changes (7)" in sentence case, and shouting
         beside it made the smaller of the two the louder.
         IT TAKES .rl-idx-title's OWN TYPE, deliberately, so the head reads as
         one line written by one hand: same size, same weight, same zeroed
         tracking. What it does NOT take is that rule's ink or its accent
         underline — the title is the column's name and this is a label for the
         dropdown beside it, so it stays on the label shade. Sentence case
         comes from the dictionary, which has said 'Whose asks' all along; only
         the CSS was shouting. */}
  .redline-page .rl-idx-fk{font-size:var(--t-meta);font-weight:var(--w-title);letter-spacing:0;
    line-height:1.25;color:var(--color-neutral-600);margin-right:auto}

  ${''/* THE BAND HEADING IS A FILLED STRIP, edge to edge, with the count
         beside the words. Small, uppercase, quiet — it is a signpost over the
         rows, not one of them (this file's own rule about captions) — and the
         fill is what separates one pile from the next now that the rows
         underneath carry no boxes of their own. It bleeds to the column's
         walls: the rail's own 16px inset is cancelled and put back inside, so
         the strip runs the full width while the words line up with the rows. */}
  
  .redline-page .rl-band[data-rl-band="awaiting"]{color:var(--st-amber-fg)}
  
  .redline-page .rl-card-d .rl-card-face{display:inline-flex;gap:10px;align-items:center;flex-wrap:wrap;
    justify-content:flex-end;min-width:0}
  .redline-page .rl-card-d .rl-card-face button{border:0;background:none;padding:0;height:auto;min-height:0;
    font-size:var(--t-meta);font-weight:var(--w-title);line-height:18px;cursor:pointer;white-space:nowrap}
  ${''/* ---- THE MARK BESIDE THE WORD (Young ruled 17 Sep 2026, "option C") ----
         A button carrying a mark is a row of TWO things, so it says so:
         inline-flex, centred, one gap. Asked with :has() rather than given to
         every face button, so a verb the table has no honest symbol for is
         left exactly as it is drawn today rather than growing a gap beside
         nothing.
         THE ROW DOES NOT GROW. The mark is 15px inside the button's own 18px
         line-height, so the taller of the two is still the text — measured on
         a real page, the face is 18px tall before and after, and the verbs
         still sit on one line (redline-verify 29j and 29k).
         NO COLOUR IS NAMED HERE, deliberately: the symbol is stroked in
         currentColor, so each mark inherits its verb's own ink from the four
         rules above. That is what keeps Edit the colour it is today and
         Discard ruby without this rule knowing either. */}
  .redline-page .rl-card-d .rl-card-face button:has(.rl-verb-i){display:inline-flex;
    align-items:center;gap:6px}
  .redline-page .rl-card-d .rl-card-face .rl-verb-i{flex:none;width:15px;height:15px}
  .redline-page .rl-card-d .rl-card-face button:hover{text-decoration:underline;background:none}
  .redline-page .rl-card-d .rl-card-face .rl-acc{color:var(--st-green-fg)}
  .redline-page .rl-card-d .rl-card-face .rl-rej{color:var(--st-ruby-fg)}
  .redline-page .rl-card-d .rl-card-face .rl-edit,.redline-page .rl-card-d .rl-card-face .rl-send{color:var(--accent-ink)}
  .redline-page .rl-card-d .rl-card-face .rl-verb-ai{color:var(--accent-ink)}
  ${''/* ---- DISCARD IS RUBY, AND IT IS LAST (Young ruled 17 Sep 2026) ----
         It was grey, sitting third among five accent words. On a row where
         every verb is a bare word the grey read as "unavailable" rather than
         "careful", and it was the only press there that throws work away.
         Ruby is what this column already spends on Reject, for the same
         reason. rlRowFaceVerbs moves it to the end of the row, away from the
         four you can undo. */}
  .redline-page .rl-card-d .rl-card-face [data-rl-retract]{color:var(--st-ruby-fg)}
  .redline-page .rl-card-d .rl-card-track{white-space:normal}
  
  .redline-page .rl-card-d .rl-card-track .rl-ladder-track{margin:0}
  .redline-page .rl-band{display:flex;align-items:center;gap:var(--s-2);
    margin:0;padding:7px var(--s-4) 6px;background:var(--color-neutral-100);
    border-top:1px solid var(--color-divider);border-bottom:1px solid var(--color-divider);
    font-size:var(--t-micro);font-weight:var(--w-title);letter-spacing:.09em;
    color:var(--color-quiet)}
  .redline-page .rl-band:first-child{border-top:0}
  ${''/* THE COUNT SITS AT THE RIGHT WALL, not beside the words. A pile's
         number is scanned down a column rather than read as part of its name,
         and against the wall the seven of them line up. */}
  .redline-page .rl-band b{margin-left:auto;flex:none;
    font-weight:var(--w-title);color:var(--color-neutral-600)}
  .redline-page .rl-band span{min-width:0;overflow:hidden;text-overflow:ellipsis;
    white-space:nowrap}

  ${''/* THE CARD IS A ROW, AND IT IS NOT A CARD.
         The reference draws these as hairline-separated ROWS on the column's
         own surface — no border, no fill, no shadow, no coloured spine — with
         the reference line over the bold summary at the left and the acts at
         the right, level with the two lines between them.

         A FIRST PASS KEPT HaTi'S BOX AND STACKED THE TWO HALVES, because side
         by side the text was being crushed to about a hundred pixels. That was
         the right measurement and the wrong conclusion: what was eating the
         row was HaTi's own BORDERED buttons and its amber provenance strip,
         neither of which the reference carries. Take those two off and the row
         fits with room to spare. Fix the cause, not the symptom.

         THE SPINE GOES WITH THE BOX, said out loud: data-rl-origin is still
         stamped and still means what it meant, and whose ask this is is on the
         meta line in words. */}
  ${''/* ---- TWO THIRDS, ABOVE A FLOOR (owner-asked 26 Aug 2026) ----
         It was a flex row: the acts a fixed block, the wording whatever was
         left. That is not the same promise. Two thirds of the row is the
         wording and one third is the acts, until a third would be narrower
         than the acts THEMSELVES — from there --rl-verb-floor holds and the
         wording gives instead. So the proportion is DECLARED rather than
         emergent, and the verbs and the ⋯ can be promised never to be squeezed
         off however hard the divider is dragged. MEASURED at the divider's own
         minimum of 300px: the acts stop at the floor and nothing clips.

         THE FLOOR IS THE WIDEST PAIR THIS COLUMN DRAWS — Accept, Reject and
         the ⋯ at 12px/700 with two 12px gaps — plus a pixel of slack. It is a
         token so the next type pass moves one number rather than hunting one.

         basis:0 IS GONE WITH THE FLEX, and its reasoning is answered by the
         grid instead: minmax(0,2fr) is the same guarantee in the same place —
         the text track may shrink below its content, so a long summary elides
         inside its track rather than pushing the acts onto a second line. */}
  ${''/* ---- THE RULE SITS BETWEEN THE ROWS, NOT UNDER ONE OF THEM
         (owner-asked 26 Aug 2026, measured against the reference column) ----
         THE ROW NEVER RESET .rl-card's margin-bottom, and that is the whole of
         what made this column read loose. The flat row replaced a boxed card
         that stood 11px clear of the next one; the box went and its margin
         stayed, so every row carried 11px of empty column under it AND a
         hairline on the row below. MEASURED: 22.5px of air above the line and
         11.5px below, so the rule hugged the row beneath rather than dividing
         the two, and the pitch was 67px against the reference's 53.
         margin:0 puts the line in the middle by construction — the padding
         above it and the padding below it are the same number — and 9px is
         that number, the reference's own. */}
  .redline-page .rl-card-d{padding:9px var(--s-4);margin:0;border:0;
    border-radius:var(--radius);
    border-top:1px solid var(--color-divider);background:none;box-shadow:none;
    ${''/* ---- AND IT IS ONE COLUMN NOW: THREE LINES (Young ruled 17 Sep
           2026, "Image 2 = D") ----
           The two-thirds promise above is history for this row and the note is
           kept because its REASON is what makes this safe. It was a real
           promise honestly kept, and it still cost the wording a third of the
           row on every change — INCLUDING the rows whose acts were two words
           wide, because --rl-verb-floor is one width for the whole column.
           The clause name was cut at "Fees, Billing, an…" on the owner's own
           screen at an ordinary width.

           THE VERBS DROP TO A ROW OF THEIR OWN, at the right wall where they
           already sat, and nothing is held back at the right any more: the
           clause name takes line one and the summary line two, each with the
           whole column. That is why these verbs keep their WORDS — symbols
           were only ever wanted because the words were stealing that width,
           and the owner was shown both and picked the height instead.

           THE COST IS HEIGHT and it is the only one: about half a row per
           change, so a column of twenty shows roughly four fewer. Said out
           loud to the owner before it was built.

           --rl-verb-floor STAYS DECLARED: the counterparty's boxed card and
           their receipt are drawn by the rules further up this sheet and are
           untouched by any of this. */}
    display:grid;grid-template-columns:minmax(0,1fr);
    align-items:start;gap:2px}
  .redline-page .rl-card-d > .rl-card-txt{min-width:0}
  ${''/* ---- THE FRONT EDGE IS GONE (owner-asked 26 Aug 2026: "delete the
         color coding of theirs vs mine as I am still thinking of a better
         solution") ----
         It was a 3px spine — teal for ours, amber for theirs — put back on
         26 Aug when the WHOSE ASKS filter was retired and the column lost its
         fastest reading of whose ask a change was. The owner has taken both
         away for now and is weighing a third answer, so this records the
         removal rather than hiding it: the row pads a plain 16px on its left
         like every other edge in this column, and the reference column it is
         being matched to carries no spine either.

         NOTHING BUT THE COLOUR WENT. data-rl-origin is still stamped on every
         row, so whichever answer replaces this is a rule to write and not a
         fact to go and find again — and whose ask it is is still said in words
         on the meta line and under the pile's own heading.

         THE BOXED CARD KEEPS ITS OWN SPINE, thirteen hundred lines up, and is
         deliberately untouched: that is the counterparty's seat and the
         owner's preview of it, where the rows carry no headings and the edge
         is the only thing answering the question. */}
  .redline-page .rl-card-d:first-child,
  ${''/* ================================================================
         ONE CONTROL ON THE FACE, AND THE CARD OPENS DOWNWARDS
         (owner-ruled 2 Sep 2026)
         ----------------------------------------------------------------
         The face is the reference, the wording and Open. THE BODY SPANS BOTH
         COLUMNS — grid-column:1/-1 — because the card is a two-track grid and
         a body left in the first track would be squeezed into two thirds of a
         column that is already the narrow half of the page.

         THE OPEN BUTTON IS GONE (Young ruled 15 Sep 2026, of the artifact's
         row: "Remove it"), and its rules with it: .rl-card-open, .rl-open-cv
         and the open-state accent below are STALE. .rl-open-btn stays — that
         is the COUNTERPARTY seat's own Open onto the clause panel, a different
         control with a different job, and it is still drawn there. */}
  .redline-page .rl-card-d > .rl-card-side{justify-content:flex-end}
  ${''/* The card body's own rules below are STALE on this seat with Open: no
         row draws .rl-cb-wrap any more. They are left in place because the
         COUNTERPARTY's card and the contract tab's card are unaffected by that
         ruling, and because removing a block of dressing is how a surface that
         still uses it goes bare without anything failing. */}
  .redline-page .rl-cb-wrap{grid-column:1 / -1;min-width:0}
  .redline-page .rl-cb{padding:2px 0 4px}
  .redline-page .rl-cb-blk{margin-top:var(--s-3)}
  .redline-page .rl-cb-k{margin:0 0 5px;font-size:var(--t-micro);font-weight:var(--w-title);
    color:var(--color-quiet)}
  ${''/* The wording sits on the raised strip this product uses for a quotation
         of the document, so it reads as the paper rather than as more card. */}
  .redline-page .rl-cb-q{font-size:var(--t-meta);line-height:1.6;
    background:var(--surface-2);border:1px solid var(--color-divider);
    border-radius:var(--radius);padding:9px 11px}
  ${''/* WHAT IS NOT SHOWN, SAID QUIETLY. It is a fact about the quotation
         above it, so it sits directly under that strip in the label shade and
         at the smallest reading size — never amber, and never a band: nothing
         is owed and nothing is wrong, the whole clause is simply on the paper
         beside it. */}
  .redline-page .rl-cb-omit{margin:5px 0 0;font-size:var(--t-label);
    color:var(--color-neutral-600)}
  ${''/* ---- COPILOT'S READ (owner-chose it 9 Sep 2026) ----
         A HAIRLINE AND NOTHING ELSE. It is the one thing in this card that is
         a judgement rather than a fact off the record, so it is set apart --
         and one rule does that where a box or a fill would make a card inside
         a card, which is what the flat row was built to stop.
         THE VERDICT CARRIES THE TONE AND THE QUIET ONE CARRIES NONE. Read it
         is what the engine answers on most changes, so a tinted chip there
         would put a coloured mark on every card in the column and the two
         verdicts that mean something would stop being read. Same argument as
         a count that is only amber when something is actually late. */}
  .redline-page .rl-rd{margin-top:var(--s-4);padding-top:var(--s-3);
    border-top:1px solid var(--color-divider)}
  .redline-page .rl-rd-k{display:flex;align-items:center;gap:var(--s-2)}
  .redline-page .rl-rd-v{margin-left:auto;font-size:var(--t-label);
    font-weight:var(--w-title);
    padding:1px 7px;border-radius:var(--radius);white-space:nowrap}
  .redline-page .rl-rd-accept{color:var(--st-green-fg);background:var(--st-green-bg)}
  .redline-page .rl-rd-push{color:var(--st-amber-fg);background:var(--st-amber-bg)}
  .redline-page .rl-rd-escalate{color:var(--st-ruby-fg);background:var(--st-ruby-bg)}
  ${''/* No tint, no letter-spacing bump: it recedes into the label shade. */}
  .redline-page .rl-rd-review{color:var(--color-neutral-600);background:none;padding-left:0;padding-right:0}
  .redline-page .rl-rd-why{margin:0;font-size:var(--t-meta);line-height:1.55;
    color:var(--color-text)}
  ${''/* The label and its value on one line, the label fixed so several of
         them line up, the value taking what is left and wrapping under
         nothing. */}
  .redline-page .rl-rd-f{display:flex;gap:var(--s-2);margin:6px 0 0;
    font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600)}
  .redline-page .rl-rd-f b{flex:0 0 96px;font-weight:var(--w-title);
    color:var(--color-neutral-600)}
  .redline-page .rl-rd-f span{flex:1 1 auto;min-width:0;color:var(--color-text)}
  ${''/* ---- THE @ PICKER (owner-asked 2 Sep 2026) ----
         It hangs OVER the composer rather than pushing it down: a list that
         reflows the box while somebody is typing into it moves the thing under
         their hand. The foot is the positioned ancestor, so it follows the
         composer wherever the composer is drawn — the card and the drawer are
         the same markup and this dresses both.
         SCROLLS INSIDE ITSELF past a handful of people, because a workspace
         has as many colleagues as it has, and a list that grows without bound
         is one that runs off the end of a card. */}
  .redline-page .rl-np-foot{position:relative}
  .redline-page .rl-np-tags{position:absolute;left:0;right:0;bottom:100%;
    margin-bottom:4px;z-index:3;max-height:184px;overflow:auto;
    background:var(--surface-3);border:1px solid var(--color-divider);
    border-radius:var(--radius);box-shadow:var(--sh2, 0 4px 14px rgba(15,23,42,.14));
    padding:4px}
  .redline-page .rl-np-tag{display:flex;gap:8px;align-items:baseline;width:100%;
    text-align:left;border:0;background:none;padding:6px 8px;cursor:pointer;
    font-size:var(--t-meta);color:var(--color-text)}
  .redline-page .rl-np-tag b{font-weight:var(--w-title)}
  .redline-page .rl-np-tag span{font-size:var(--t-label);color:var(--color-neutral-600);
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  ${''/* THE LIVE ROW IS THE KEYBOARD'S, so hover and arrow keys say the same
         thing rather than two different ones. */}
  .redline-page .rl-np-tag:hover,
  .redline-page .rl-np-tag.on{background:color-mix(in srgb, var(--accent-solid) 10%, transparent)}
  .redline-page .rl-np-tag-none{margin:0;padding:6px 8px;font-size:var(--t-label);
    color:var(--color-neutral-600)}
  ${''/* A TAGGED NAME IN A FILED NOTE. The accent ink — the one with a night
         answer — and no fill: it is a name that was said, not a control. */}
  /* .rl-np-at MOVED TO index.html, UNSCOPED, on 2 Sep 2026: this panel draws in
     the shell's own drawer as well as on this page, and a rule scoped here left
     a tagged name plain in the drawer. See the note beside it there. */
  .redline-page .rl-cb-acts{margin-top:var(--s-3);padding-top:10px;
    border-top:1px solid var(--color-divider)}
  .redline-page .rl-cb-notes{margin-top:var(--s-3);padding-top:10px;
    border-top:1px solid var(--color-divider)}
  ${''/* The drawer's own note list, at the card's measure. The panel gives it
         a scroller and a height; in a card the column is already the scroller,
         so it simply flows. */}
  .redline-page .rl-cb-list{display:flex;flex-direction:column}
  .redline-page .rl-cb-none{margin:6px 0;font-size:var(--t-meta);
    color:var(--color-neutral-600)}
  .redline-page .rl-band + .rl-card-d{border-top:0}
  .redline-page .rl-card-d:hover{background:none}
  .redline-page .rl-card-d .rl-card-txt{flex:1 1 0;min-width:0;margin:0;padding:0}
  ${''/* ---- THE REFERENCE LEADS AND THE REDLINE READS QUIETLY
         (owner-asked 2 Sep 2026, off a render: "the change number and clause
         to be in bold and black font while the redline is not in bold and in
         grey but with both keeping the same font size") ----

         THIS REVERSES IN PLACE THE 25 Aug EXCEPTION THAT STOOD HERE, and the
         reasoning is kept because it is the useful part: the summary held the
         PRIMARY ink as a deliberate departure from "primary is 14px and up",
         on the ground that it is the wording of the change and the one thing a
         reader is here to read. The owner has looked at the column in place and
         ruled the other way — what a reader scans this column FOR is which
         change, on which clause — so bold black moves from the wording to the
         reference above it and the wording takes the label shade.

         BOTH LINES AT ONE SIZE, AND THAT IS THE OWNER'S OWN WORDS. The
         reference goes 11 to 13 rather than the summary coming down to 11:
         nothing shrinks, so the wording stays exactly as legible as it was and
         only the quieter line grows. It costs about 3px a row, which the column
         has — it is beside the paper rather than above it, so the contract's
         own pixels are untouched.

         WITH ONE SIZE ON BOTH LINES, WEIGHT AND INK ARE WHAT SEPARATE THEM,
         which is why the line boxes are one number: two 13px lines set 15 and
         18 would read as a mistake rather than as a pair.

         AND IT SPENDS ONE SIGNAL, said out loud rather than discovered. A
         settled change was told apart from a live one by its summary dropping
         to the regular weight and the label shade — which is now what EVERY
         summary does, so the rule that did it is deleted rather than left
         restating the base (a declaration that changes nothing is noise the
         next reader has to rule out, and f246 asserts its absence). What still
         separates a settled row from a live one is the BAND HEADING over its
         pile, which is a stronger statement than a shade was. If the
         difference is ever wanted back inside the row it wants its own mark —
         the reference in the label shade on a settled row is the obvious one,
         and it is one rule.

         SCOPED TO THIS ROW, deliberately: the counterparty's boxed card and
         their receipt draw the same two classes off the base rule further up
         and are untouched. */}
  .redline-page .rl-card-d .rl-card-meta{font-size:var(--t-meta);font-weight:var(--w-title);
    color:var(--color-text);line-height:18px;
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0}
  .redline-page .rl-card-d .rl-card-sum{font-size:var(--t-meta);font-weight:var(--w-body);
    color:var(--color-neutral-600);line-height:18px;margin-top:1px;
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  ${''/* ---- FINISHED BUSINESS STEPS BACK (owner-asked 2 Sep 2026, off a
         render: "I want to have the accepted and withdrawn clause where they
         are currently in black font to be grey") ----
         The reference keeps its SIZE and its BOLD WEIGHT — only the ink drops
         — so a settled row still reads as a reference over a summary and
         simply recedes as a whole. THE GREY IS THE SUMMARY'S OWN, never a
         second shade: the whole row lands on one ink, which already has a
         night answer and measures 6.3:1 on the white column.

         RL_QUIET_BANDS IS THE NARROWER SET AND ITS NOTE SAYS WHY refused is
         not in it. SCOPED TO THIS ROW: the counterparty's boxed card and their
         receipt read the base rule further up the sheet and draw no bands at
         all, so neither can pick this up. */}
  .redline-page .rl-card-d.rl-card-quiet .rl-card-meta{color:var(--color-neutral-600)}
  ${''/* THE THIRD LINE, AT THE RIGHT WALL. justify-content was already
         flex-end when the verbs were a column of their own; what changes is
         that they are now a ROW of the grid, so the wall they line up against
         is the card's rather than a third of it. It wraps now — on a narrow
         divider five words will not fit one line, and clipping a verb off the
         end is the one thing --rl-verb-floor existed to prevent. */}
  .redline-page .rl-card-d .rl-card-side{display:flex;align-items:center;
    justify-content:flex-end;flex-wrap:wrap;gap:var(--s-3);min-width:0;margin-top:3px}
  ${''/* The provenance and reviewer strips take the whole row's width and drop
         under it — they are rare, and none may be dropped (a row with a hole
         in it and the explanation elsewhere is worse than either).

         AND THEY STOP SHOUTING. They were filled amber blocks with a 3px edge,
         written for a card that had a box of its own; on a column of flat rows
         they became the loudest object on the page and taller than the change
         they annotate. The reference draws no such block. So the FILL and the
         EDGE go and the amber INK stays, which is what carries a caution once
         nothing else on the row is filled — the same argument the status word
         two rules up already makes. NOT ONE WORD CHANGES. */}
  .redline-page .rl-card-d .rl-card-info,
  .redline-page .rl-card-d .rl-card-why,
  .redline-page .rl-card-d .rl-card-behalf,
  .redline-page .rl-card-d .rl-card-rvnote{grid-column:1/-1;margin-top:var(--s-1);
    background:none;border:0;padding:0;font-size:var(--t-label);line-height:16px}
  .redline-page .rl-card-d .rl-card-why-k{margin-bottom:0;margin-right:6px;
    display:inline;font-size:var(--t-micro)}

  ${''/* THE STATE IS A DOT AND A WORD, inline with the verbs — never a filled
         chip: five chips down a column read as five buttons, which is the
         argument the register's own stage column settled the same way.

         IT IS STILL .rl-badge AND STILL ITS OWN TONE CLASS, which is the whole
         of why this is safe: the rule three hundred lines up says that slot
         keeps its identity because half this product and half the suite ask it
         where a change stands. This adds a DOT and a size; it does not invent
         a second status element. A first pass called it .rl-state and broke
         about a dozen checks that resolve the card's state by the one class
         that has always meant it.

         AND THE DOT IS currentColor, so the four tone rules above give it its
         colour for free and there is nothing to keep in step. */}
  .redline-page .rl-card-d .rl-badge{display:inline-flex;align-items:center;gap:6px;
    font-size:var(--t-meta);font-weight:var(--w-title);white-space:nowrap}
  .redline-page .rl-card-d .rl-badge i{width:7px;height:7px;flex:none;border-radius:50%;
    background:currentColor}

  ${''/* THE VERBS ARE BARE COLOURED WORDS — the reference's own drawing, and
         this is scoped to .rl-card-d so the counterparty's card keeps its
         outlines and so does every head row on the page. It does not reverse
         24 Aug's "every button carries the head row's line": that ruling was
         about the HEAD ROW, and applying it here was the wrong precedent — a
         row of three bordered buttons is what crushed the text this card
         exists to show. The INK is untouched and is what still tells them
         apart: teal to agree, red to refuse, teal for the alternative. */}
  ${''/* ---- THE VERBS ARE INSIDE THE CARD NOW (owner-ruled 2 Sep 2026) ----
         They WRAP here, which the row could not afford and the body can: this
         is every verb the change carries rather than the two that fitted, so a
         change with four of them takes a second line instead of hiding two
         behind a menu. The INK is untouched and is what tells them apart. */}
  .redline-page .rl-card-d .rl-card-verbs{margin-top:0;gap:var(--s-3);flex-wrap:wrap}
  .redline-page .rl-card-d .rl-card-verbs button{border:0;background:none;padding:0;
    height:auto;min-height:0;font-size:var(--t-label);font-weight:var(--w-label);line-height:18px}
  .redline-page .rl-card-d .rl-card-verbs button:hover{background:none;color:var(--color-text)}
  ${''/* COPILOT KEEPS ITS OWN COLOUR, inherited from the ⋯ menu's lead row —
         the same violet .rl-btn-alt has carried since the playbook pass. It is
         the one verb in this bar that is not a decision about the change, and
         a night answer because the ramp it comes from has none. */}
  .redline-page .rl-card-d .rl-card-verbs button.rl-verb-ai{color:#6d28d9}

  ${''/* THE OVERFLOW. The button is the glyph alone; the menu names the change
         it belongs to, because one floating over a column of six cards has to
         say which. Anchored to the card rather than the window so it travels
         with the row when the column scrolls. */}
  ${''/* ---- THE NOTES COUNT ON A ROW'S FACE ----
         (owner-asked 27 Aug 2026.) A quiet mark, not a verb: it decides
         nothing, it opens the panel. It hides at zero — the alert dot's own
         rule — so a column nobody has discussed carries none of these.

         IT SHARES THE CLAUSE NAME'S LINE AND NOT THE ACTS COLUMN. A first pass
         put it beside the verbs and grew --rl-verb-floor by 34px to hold it —
         and MEASURED at a 458px column that made the floor bite where the
         declared two thirds used to hold, so the proportion this column
         promises stopped being true at every ordinary width, on every row,
         including the rows with no notes at all. Here the cost lands on the
         rows that earned it: the name elides ~34px earlier, and only where
         there is something to count. flex:none, so the NAME is what gives. */}
  .redline-page .rl-card-metarow{display:flex;align-items:center;gap:var(--s-2);min-width:0}
  .redline-page .rl-card-id{margin-left:auto;flex:none;font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-body);color:var(--color-neutral-500)}
  .redline-page .rl-head :is(.rl-focus-door,.rl-edit-clause-door){gap:6px;padding:0 var(--pad-ctl-x);justify-content:center;flex:none;white-space:nowrap}
  .redline-page .rl-head .rl-focus-door[aria-pressed="true"]{background:var(--nav-well)}
  .redline-page .rl-card-metarow > .rl-card-meta{flex:1 1 auto;min-width:0}
  ${''/* ---- THE ROW IS TITLE · VERBS OVER ONE FULL-WIDTH LINE (the artifact's row, 14 Sep 2026) ----
         The head becomes display:contents so its two lines are grid children in their own right: the
         reference on row 1 beside the verbs, the argument (the track, or the rung sentence) on row 2
         across the whole width. The verbs take their own width (max-content) and never wrap; the
         reference is what elides. Open is a bare word like its siblings now that the face carries the
         verbs the artifact draws. WRITTEN AFTER the row's own grid and side rules, because it beats
         them by ORDER at equal specificity. */}
  
  ${''/* ---- AND THEN IT BECAME THREE LINES (Young ruled 17 Sep 2026,
         "Image 2 = D") ----
         THIS IS THE RULE THAT GOVERNS, and the base grid 300 lines up is not:
         both are (0,2,0) and this one is later, so it wins by ORDER — which
         its own note above says, and which is exactly how the first draft of
         this change came to declare one column up there and still measure two
         down here. The browser reported it; the source read correct.

         The verbs leave row 1 for a row of their own, so nothing is reserved
         at the right at all and the clause name takes the WHOLE width. That is
         what makes the words viable: symbols were only ever wanted because the
         verbs were eating a third of every row, the rows with two words of
         acts included, and the owner was shown both and picked the height.

         THE COST IS HEIGHT, about half a row per change. Said out loud before
         it was built. */}
  .redline-page .rl-card-d{grid-template-columns:minmax(0,1fr);row-gap:2px}
  .redline-page .rl-card-d > .rl-card-txt{display:contents}
  .redline-page .rl-card-d .rl-card-metarow{grid-column:1 / -1;grid-row:1;min-width:0}
  .redline-page .rl-card-d .rl-card-sum{grid-column:1 / -1;grid-row:2;margin-top:0}
  ${''/* THE THIRD LINE, at the right wall it already lined up against — what
         changes is that the wall is now the card's rather than a third of it.
         It still wraps: on a narrow divider five words will not fit one line,
         and clipping a verb off the end is the one thing --rl-verb-floor
         existed to prevent. */}
  .redline-page .rl-card-d > .rl-card-side{grid-column:1 / -1;grid-row:3;min-width:0;
    justify-content:flex-end;flex-wrap:wrap;row-gap:2px;margin-top:3px}
  .redline-page .rl-card-d .rl-card-face{flex-wrap:wrap;row-gap:2px}
  ${''/* COPILOT'S PREPARED ANSWER (27 Sep 2026) takes a line of its own under
         the row's second line, and the verbs step down one — every .rl-card-sum
         is placed on row 2, so without this it was drawn on top of the first. */}
  .redline-page .rl-card-d .rl-card-sum.rl-card-prep{grid-row:3}
  .redline-page .rl-card-d:has(.rl-card-prep) > .rl-card-side{grid-row:4}
  ${''/* WHO HAS ANSWERED, on a contract with two negotiating parties (owner's
         iPad, 11 Oct 2026: "the redline panel has words overlapping"): the
         party line is a .rl-card-sum too, so it was placed on row 2 OVER the
         row's argument. It takes the next line; Copilot's answer and the verbs
         step down one more. */}
  .redline-page .rl-card-d .rl-card-sum.rl-card-party{grid-row:3}
  .redline-page .rl-card-d:has(.rl-card-party) .rl-card-sum.rl-card-prep{grid-row:4}
  .redline-page .rl-card-d:has(.rl-card-party) > .rl-card-side{grid-row:4}
  .redline-page .rl-card-d:has(.rl-card-party):has(.rl-card-prep) > .rl-card-side{grid-row:5}
  ${''/* ---- AND THE STRIPS TAKE THE WHOLE WIDTH UNDER BOTH (15 Sep 2026) ----
         The sentences and the reviewer's verdict buttons that rode in the card
         body until Open went. Row 3 of this row's own grid, so they sit under
         the argument line rather than beside the verbs, and they carry the
         gap rather than the row (a row-gap would space every card, and these
         are absent on nearly all of them). */}
  .redline-page .rl-card-d > .rl-card-actions{grid-column:1 / -1;min-width:0;margin-top:var(--s-2)}
  .redline-page .rl-card-d > .rl-card-actions > *:first-child{margin-top:0}
  .redline-page .rl-card-notes{display:inline-flex;align-items:center;gap:4px;flex:none;
    border:0;background:none;padding:0;font:inherit;font-size:var(--t-label);
    font-weight:var(--w-strong);color:var(--color-neutral-600);cursor:pointer;line-height:18px}
  .redline-page .rl-card-notes svg{width:13px;height:13px;display:block}
  .redline-page .rl-card-notes b{font-weight:var(--w-title)}
  .redline-page .rl-card-notes:hover{color:var(--accent-ink)}
  ${''/* The clause panel's line, where the note box used to be. A door, drawn
         quiet, because the panel's own acts lead and this is a way out to
         somewhere else. */}
  .redline-page .rl-cp-notes-go{display:inline-flex;align-items:center;gap:5px;margin-top:var(--s-1);
    border:0;background:none;padding:0;font:inherit;font-size:var(--t-label);
    font-weight:var(--w-strong);color:var(--accent-ink);cursor:pointer}
  .redline-page .rl-cp-notes-go:hover{text-decoration:underline}
  .redline-page .rl-more{position:relative;flex:none}
  .redline-page .rl-more-btn{border:0;background:transparent;padding:0 2px;
    font:inherit;font-size:var(--t-card);line-height:1;cursor:pointer;
    color:var(--color-neutral-600)}
  .redline-page .rl-more-btn:hover{color:var(--color-text)}
  ${''/* ---- IT NEVER OPENS OFF THE BOTTOM OF THE PAGE (owner-asked 26 Aug
         2026: "the dropdown always has to be fully visible. If you are at the
         bottom of the page then the dropdown should drop up") ----
         It was top:100% and nothing else, so a card near the foot of the
         column opened its menu into the space below the column — clipped by
         the scroller, with the last row or two simply unreachable. The card
         most likely to need its menu is the one at the bottom, because that is
         where the newest work sits.
         TWO HALVES, and both are needed. The rl-more-up class flips it to open
         UPWARDS, chosen by measurement in the handler rather than by a guess
         here — CSS cannot see how much room is left. And a max-height with its
         own scroll, because on a short window a long menu fits in NEITHER
         direction and flipping it would only move which rows are lost.
         --rl-more-max is written by the handler from the room it measured; the
         fallback is for a menu shown before anything measures it. */}
  .redline-page .rl-more-menu{position:absolute;top:100%;bottom:auto;right:0;z-index:8;
    min-width:210px;background:var(--color-surface);
    border:1px solid var(--color-divider);box-shadow:var(--shadow-md);padding:var(--s-1) 0;
    max-height:var(--rl-more-max,70vh);overflow-y:auto;overscroll-behavior:contain}
  .redline-page .rl-more-menu.rl-more-up{top:auto;bottom:100%}
  .redline-page .rl-more-menu[hidden]{display:none}
  ${''/* .rl-more-head is RETIRED (owner-asked 26 Aug 2026, in a parallel
         session) — the menu names no change any more; the card it hangs off
         does, and the same press now lights that card. Its rule is deleted
         rather than left standing: a selector nothing emits is a mention, and
         mentions of retired things get flagged. */}
  ${''/* ---- ONE SIZE, NO BOLD, NEVER WRAPPED (owner-asked 26 Aug 2026) ----
         "The drop down should always be the same font size as Edit and Send,
         not in bold size, never wrap texted."

         --t-label IS Edit and Send's own size — the face verbs a few pixels
         above are dressed by .rl-card-d .rl-card-verbs button at that same
         token — so this is written as the RELATION the owner asked for rather
         than as a number, and the next type pass moves both together or
         neither.

         NO BACKTICK MAY APPEAR IN A COMMENT HERE: this file returns its CSS
         from a template literal, so one ends the string and a balanced pair
         gets the words between them EVALUATED. f236 caught this very sentence.

         NOWRAP IS A GUARANTEE, not a measurement: no label, in either
         language, at any menu width, can drop to a second line. The menu has
         a min-width and grows to its longest row instead, which is what a
         menu is for. It is the LABEL that gets shorter when one does not fit
         — see ng_row_open_panel — never the type. */}
  .redline-page .rl-more-row{display:flex;align-items:center;gap:var(--s-2);
    width:100%;text-align:left;border:0;white-space:nowrap;
    background:transparent;padding:var(--s-2) var(--s-3);font:inherit;font-size:var(--t-label);
    font-weight:var(--w-body);color:var(--color-text);cursor:pointer}
  .redline-page .rl-more-row:hover{background:var(--color-neutral-100)}
  ${''/* The mark takes the row's own ink and never shrinks: flex:none, or a
         long label squeezes the symbol out of shape rather than widening the
         menu. Sized against the type so the two move together. */}
  .redline-page .rl-more-i{flex:none;width:15px;height:15px;color:inherit}
  ${''/* COPILOT IS VIOLET HERE, as it is everywhere else in this product —
         the reference draws this row in the Copilot colour rather than the
         workspace accent, and .rl-btn-alt on the control bar has carried the
         same violet since the playbook pass was built. */}
  ${''/* THE VIOLET STAYS, THE WEIGHT GOES. Copilot's colour is how this
         product names it everywhere; the extra weight was the second mark for
         one fact and it is what the owner pointed at. */}
  .redline-page .rl-more-row.rl-more-lead{color:#6d28d9}
  ${''/* A RULE UNDER THE TWO DOORS. The reference groups the menu: the two
         ways INTO this change's wording, then the two things you do ABOUT it.
         Drawn on the row that opens the second group, so a menu that offers
         only the first group draws no stray line. */}
  ${''/* ---- WHAT THE FACE COULD NOT HOLD (owner-asked 25 Aug 2026) ----
         The card's own verbs, laid out as menu rows. They arrive as the SAME
         buttons the face draws — see rlCardMoreHtml — so the ink is each verb's
         own (Reject red, Send green) and only the box changes: full width, a
         row's padding, left-aligned like every other row here. The group is
         ruled off from the doors below it, which are a different kind of thing:
         these ACT on the change, those go somewhere. */}
  .redline-page .rl-more-verbs{display:flex;flex-direction:column;
    border-bottom:1px solid var(--color-divider);padding-bottom:2px;margin-bottom:2px}
  ${''/* The borrowed verbs read as the rows they now are: the same size as the
         face's Edit and Send, the same regular weight, the same symbol gutter.
         The 13.5px here was a half-pixel left behind by an earlier pass — a
         fractional size renders soft, which is this page's own rule. */}
  .redline-page .rl-more-verbs button{display:flex;align-items:center;gap:var(--s-2);
    width:100%;text-align:left;
    border:0;background:none;font:inherit;font-size:var(--t-label);font-weight:var(--w-body);
    line-height:1.5;padding:7px var(--s-3);white-space:nowrap;cursor:pointer}
  .redline-page .rl-more-verbs button:hover{background:var(--color-neutral-100);
    text-decoration:none}
  ${''/* EACH VERB KEEPS ITS OWN INK. The colours are scoped to .rl-card-verbs,
         which these are not in any more — so they are named again here reading
         the SAME tokens, never a second set of values. The dark answers come
         free: html.dark re-points .rl-rej and .rl-edit unscoped, and --accent-ink
         is the accent token that has a night value of its own. */}
  ${''/* THE INK STAYS AND THE WEIGHT GOES — the same call as the lead row
         above. With a symbol on every row and one weight throughout, colour is
         doing the whole job of telling these verbs apart, which is what it was
         always for. */}
  .redline-page .rl-more-verbs .rl-acc,
  .redline-page .rl-more-verbs .rl-send{color:var(--accent-ink)}
  .redline-page .rl-more-verbs .rl-rej{color:var(--danger-hover)}
  .redline-page .rl-more-verbs .rl-edit{color:var(--accent-ink-700)}
  .redline-page .rl-more-row.rl-more-cut{border-top:1px solid var(--color-divider);
    margin-top:var(--s-1);padding-top:var(--s-2)}

  .redline-page .rl-card-verbs{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;margin-top:9px}
  ${''/* ---- EVERY BUTTON WEARS THE HEAD ROW'S OWN LINE (owner-asked 24 Aug
         2026: "all the buttons should have a similar border line like share
         and more have in the platform right now") ----
         MEASURED first: Share and More carry 1px of the accent at 45%, and
         these verbs carried border:0 — Accept and Send were filled washes,
         Reject and Edit bare coloured words. So a card offered three different
         KINDS of control where the head row offers one.
         THE SAME VALUE, WRITTEN ONCE: --rl-btn-line is declared beside the head
         row's own rule and read here, so the two cannot drift the way this
         row's three accent borders once did.
         THE INK IS UNTOUCHED and is what still tells the verbs apart — accept
         green, refuse red, edit grey. What goes is the FILL: a border the same
         colour as the fill behind it is not a border, so the outline the owner
         asked for is only visible on a flat face. */}
  .redline-page .rl-card-verbs button{border:1px solid var(--rl-btn-line);border-radius:var(--radius);
    padding:0 var(--pad-ctl-x-sm);font:inherit;
    font-size:var(--t-meta);font-weight:var(--w-label);line-height:1;cursor:pointer;transition:filter var(--dur-1);
    height:var(--ctl-h-sm);display:inline-flex;align-items:center;gap:4px;background:transparent}
  /* washes darken a touch on hover in light, lift in dark — a brightness
     bump on a near-white tint is invisible */
  .redline-page .rl-card-verbs button:hover{filter:brightness(.95)}
  /* ---- THE VERBS ARE COLOUR-CODED, AND THE CODE IS FIXED ----
     Accept and Send are green, Reject and Retract are red, Edit is grey — as
     soft washes (tint background, tone text), the same clothing the status
     chips wear, because a row of solid emerald and red fills read as alarms
     on every card. Written as literal hex with explicit dark overrides rather
     than through the status tokens, because those tokens re-map in dark mode
     and a destructive verb that changes colour with the theme is a verb
     somebody presses by mistake. */
  /* ACCEPT IS THE ONE THAT LOOKS LIKE A BUTTON. Three tinted pills of equal
     weight made the reader choose between three equals, when accepting is what
     most cards are for and the other two are the exceptions. Filled accent for
     the yes; the no and the alternative recede to an outline. Fixed hex on the
     fill so it cannot re-map with the theme and be misread. */
  /* accent-700, not accent-600: white on the lighter shade
     measures 3.74:1, and these labels are 11px. The darker step is 5.5:1 and
     looks the same from a foot away. */
  ${''/* THE PRIMARY VERB GOES FLAT SO ITS OUTLINE CAN BE SEEN. It was a filled
         accent face with white ink; a border the colour of the fill behind it
         is not a border. It keeps its 700 — the row still says which verb
         leads — and takes --accent-ink, the token that HAS a dark answer, so
         the night theme needs no second rule. WHITE INK WOULD HAVE SURVIVED
         THE FILL: this rule scores (0,2,0) and the base (0,2,1), so the base's
         transparent background wins while color:#fff here would not have
         been beaten — white on a clear face. Caught by reading the cascade,
         not by looking. */}
  .redline-page .rl-card-verbs .rl-acc,.redline-page .rl-card-verbs .rl-send{
    background:transparent;color:var(--accent-ink);font-weight:var(--w-label)}
  .redline-page .rl-card-verbs .rl-acc:hover,.redline-page .rl-card-verbs .rl-send:hover{
    background:color-mix(in srgb,var(--accent-solid) 10%,transparent)}
  ${''/* ---- NO LINES ROUND THE CARD'S OWN VERBS (owner-reported 22 Aug 2026,
         off the mock-up's card: "for the cards, the bottom buttons do not have
         lines around them") ----
         This REVERSES the same day's "the outline is the verb's own ink" IN
         PLACE, and the story is worth keeping because it is this file's
         favourite trap twice over.

         These two rules were written with 'border:1px solid …' and this file's
         own comment described the result — "the no and the alternative recede
         to an outline". MEASURED that morning, both computed border-width 0:
         ".redline-page .rl-card-verbs button" sets border:0 and scores
         (0,2,1), and a bare ".redline-page .rl-rej" scores (0,2,0) and loses.
         So the outline had never once drawn, and the fix was to write them at
         the winning specificity. THE MOCK-UP AGREES WITH THE ACCIDENT, not
         with the intention: its .h-btn carries 'border:1px solid transparent'
         and only the one 'ghost' (Open) and the one filled act (Send) show an
         edge. A row of four bordered verbs at the foot of a small card is the
         fence .ui-btn-plain exists to avoid.

         SO THE BORDER GOES AND THE SPECIFICITY STAYS. The rules keep their
         three-class selector deliberately: it is what makes them win, so the
         next person who wants to give these verbs an edge gets one, and a rule
         that looks right here now really is right. What each verb keeps is its
         own INK — red for the refusal, accent for the alternative — which is
         the 17 Aug lesson (a neutral-grey control reads as furniture) and is
         untouched by this.

         redline-verify section 6 measures the computed border-width, which is
         the only place either the old fault or this decision can be seen at
         all; f89 holds the claim about what the stylesheet SAYS. */}
  ${''/* border:0 here was written when the row had none; at three classes it
         beats the base and would keep these two bare. They carry the row's own
         line now — the same variable, so nothing can drift. */}
  .redline-page .rl-card-verbs .rl-rej{background:transparent;border:1px solid var(--rl-btn-line);
    color:var(--danger-hover)}
  .redline-page .rl-card-verbs .rl-rej:hover{background:color-mix(in srgb,var(--danger-hover) 10%,transparent)}
  .redline-page .rl-card-verbs .rl-edit{background:transparent;border:1px solid var(--rl-btn-line);
    color:var(--accent-ink-700)}
  .redline-page .rl-card-verbs .rl-edit:hover{background:color-mix(in srgb,var(--accent-solid) 10%,transparent)}
  ${''/* Accent, not the neutral it carried while it had a border to hold it
     together. A bare grey word at night IS the furniture the 17 Aug report was
     about; with the outline gone the ink is the only thing left saying this is
     a control. Dark does not redefine the accent ramp, so -300 is the step
     that reads on an almost-black panel — the same correction .rl-idx-n took
     when Render B was measured. */}
  /* ---- THE SPENT SEND MARKER IS GONE FROM THE CARD (owner-asked, 13 Aug) ----
     .rl-sent, .rl-sent-tick, .rl-sent-cap and the two rules that kept the
     marker at full strength and unhovered are all DELETED — flag any mention
     of them as stale, along with the #fef3c7 amber they replaced a day
     earlier.

     THIS REVERSES A DECISION FROM A FEW COMMITS AGO. On 12 Aug the marker was
     kept, in the app's neutral tokens, on the argument that a verb vanishing
     on success leaves the reader unsure whether they pressed it. The owner has
     read that argument and decided against it: the status corner now says Sent
     in plain sight, one line above, and the loss of the second confirmation is
     weighed and accepted. So the action bar draws nothing at all where the
     Send used to be. It is not a mistake to argue with. */

  /* ---- THE LINK BETWEEN A CLAUSE AND ITS CARD ----
     Both ends light at once, whichever end was clicked, because the point of
     the pairing is that they are one thing shown twice. ON THE PAPER the mark
     is a THIN GREY DOTTED LINE (owner-asked 16 Aug 2026, off a screenshot):
     the solid accent ring read as a heavy blue box around the contract's own
     words, and the paper is the one surface that must stay quiet — an outline,
     so it costs the wording no width and moves nothing. Both seats inherit it,
     the same rule. The CARD keeps the accent ring: a row in a column is
     furniture, and there the stronger mark is what makes the pairing findable. */
  ${''/* ---- AND NOW NO LINE AT ALL ON THE PAPER (Young, 5 Oct 2026: "remove
         the dotted line around the clause") ----
         The pairing still lights the CARD (its faint ring, below) and the page
         still scrolls to the clause; on the paper the ruby margin bar of a
         redlined clause is the mark. The class stays — the pairing reads it. */}
  .redline-page .rl-clause.is-linked{outline:none}
  ${''/* ---- AND THE CARD'S RING IS FAINT NOW (owner-asked 26 Aug 2026: "the
         outline on the card should be visible but faint and not like the
         outline thickness currently in the picture") ----
         THIS REVERSES THE SENTENCE DIRECTLY ABOVE, which said the card keeps
         the accent ring because "a row in a column is furniture, and there the
         stronger mark is what makes the pairing findable". That reasoning was
         written when the cards were BOXES: a 2px accent ring read as one more
         border among many. The column is flat rows on one surface now (25 Aug
         2026), so the same 2px is the heaviest object on the whole column and
         a selected row shouts louder than the change it points at.
         WHAT IS KEPT IS THE COLOUR, and that is the half that was load-bearing:
         accent is how this page says "this and that are one thing shown
         twice", and a grey ring here would be a second vocabulary. So it stays
         accent and drops to ONE pixel at a third strength — measured on both
         themes as visible against the surface and quieter than the row's own
         text, which is what "visible but faint" has to mean.
         ONE RING, NOT A RING PLUS A BORDER: the border-color line went with the
         weight. Two marks for one fact is how they come to disagree, and on a
         flat row the border is what separates it from the row beneath it. */}
  .redline-page .rl-card.is-linked{
    box-shadow:0 0 0 1px color-mix(in srgb, var(--accent-solid) 34%, transparent)}

  /* ---- THE COLUMN'S HEAD IS A CAPTION AND A COUNT ----
     It used to be a toolbar: a filter, two bulk verbs and a second send. All
     of those are gone, so what is left is the design's own two-part line —
     what this column is on the left, how much is in it on the right.

     DRESSED LIKE THE QUEUE'S HEAD, deliberately (reported: "on top of the
     card 'tracked changes' is not professionally designed", and then again
     for balance). The caption takes .rl-q-label's own type — 9.5px/800/.12em
     — and the head earns the hairline the queue's head carries, so the two
     columns flanking the contract read as one design rather than two attempts
     at it. The same classes render in Counterparty View and on the portal, so
     all three screens change together.

     AND THEN THE STRIP CAME OFF AGAIN (Young, 10 Aug 2026, "A · Rule — the
     quiet ledger"). It got there in three steps and all three are worth
     keeping straight, because two of them were tried and rejected.

     It began as a WHITE band lying across a grey pane — .nego-index-head
     paints var(--n-paper), the ROOM's token, which resolves white — with the
     caption jammed against one end and a heavy grey pill against the other:
     two grounds, no gutter, nobody's decision. That was the imbalance. It went
     transparent, and then an ACCENT BAND was asked for deliberately: a tinted
     box with a border, the caption and count inside it and the filter on a
     tray of its own below them.

     THE BAND IS NOW A RULE. Same two-part line, same reason for it, but the
     box is gone: a caption on the left, the count on the right, a hairline
     under both, and the filter as tabs hanging off that hairline. What the box
     was buying was separation from the cards, and a rule buys the same thing
     without putting a second bordered object in a column whose whole content
     is bordered objects — three nested frames (band, card, card body) is what
     made the head read as heavy at 300px.

     IT IS STILL AN OBJECT ABOVE THE CARDS, not the top edge of a box around
     them: the pane stays transparent and the rule stops at the head's own
     bottom. That is the rule stated at .rl-col — the change column is not a
     card — and it survives the restyle intact.

     THE COUNT IS QUIETER THAN THE CAPTION, and it was once the other way
     round: a 10.5px/600 pill outweighed the 9.5px label it was answering to.
     It is mono now rather than a chip. Mono is not decoration here — it is the
     one piece of the head that is a NUMBER, it changes under the reader as
     cards are filed and decided, and tabular figures stop "1 on the table"
     and "11 on the table" shifting the words beside them. It earns the accent
     only when there is actually something on the table. */
  .redline-page .nego-pane.index{background:transparent}
  ${''/* The head's text sits INSET from the column edge (owner-asked 16 Aug
     2026, off a screenshot: "too close to the edge of the page"). The inset is
     PADDING so the bottom rule still runs the column's width — a rule that
     stopped short of its own caption would read as a broken line, and that is
     still exactly why it is padding rather than margin.
     THE INSET IS 16px SINCE THE COLUMN BECAME A CARD (22 Aug 2026). It was 2,
     which was right against a transparent pane sitting on the page and wrong
     the moment there is a card edge two pixels away — the mock-up's own rail
     insets its contents 16. The cards below take the same 16 rather than their
     old 2, so the caption, the unsent band and every card share one left edge,
     which is what the mock-up draws and what makes the column read as one
     object. The head's rule still runs the card's full inner width. */}
  /* NO RADIUS AT ALL, not even the platform's (26 Aug 2026). This is a
     HAIRLINE under a caption — background:none, border:0, one bottom rule —
     and a rule has no corners to round. It carried a 0 for as long as the
     product was square, which read as a decision; it is noise the next reader
     has to rule out, so it names none. f175 asserts the ABSENCE, which is a
     stronger claim than the literal it pinned before. */
  ${''/* ---- AND IT TAKES NO ROOM WHEN IT HAS NOTHING TO SAY (owner-asked
         26 Aug 2026: the cards take the space the strip gave up) ----
         This container's one visible tenant was the amber "N not sent" strip,
         which has been deleted and whose act now sits in the head above. Left
         as it was it would draw 10px of padding, a hairline and 12px of margin
         over nothing at all — a ruled band of empty column between the index
         and the first pile, which is the opposite of what removing the strip
         was for. It collapses to nothing by default and takes its old clothes
         back only where the read-only sentence is really drawn. Everything
         else it still holds is hidden — the engine's counters and the
         clipped postbox — so :empty cannot answer this and :has can. */}
  .redline-page .rl-idx-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;
    background:none;border:0;padding:0;margin:0}
  .redline-page .rl-idx-head:has(.nego-why){border-bottom:1px solid var(--color-divider);
    padding:0 var(--s-4) 10px;margin:0 0 var(--s-3)}
  /* The tabs carry their own bottom padding down to the rule, so the head must
     not carry it too. :has() and not a class because the filter's absence is
     decided in the renderer (a reviewer's column has no filter — see the note
     at the control) and the head should not need telling twice. Where :has()
     does not resolve, the fallback is the padding above: tabs sitting 9px
     clear of the rule rather than on it, which is a worse line and not a
     broken one. */
  .redline-page .rl-idx-head:has(.rl-fsegwrap){padding-bottom:0}
  .redline-page .rl-idx-head [hidden]{display:none!important}
  ${''/* the read-only sentence also lives inside the head; on the one-line
     head it must never share the caption's line. */}
  .redline-page .rl-idx-head .nego-why{flex-basis:100%}
  ${''/* ---- THE CAPTION SHARES THE TABS' LINE AGAIN (owner-asked 23 Aug 2026:
     "move the all, mine, their to sit next to tracked changes as opposed to
     below it") ----
     THIS REVERSES render B1 of the same day, IN PLACE. B1's reasoning was that
     "a 19px figure cannot share a line with a 12px caption without one of them
     looking like a mistake", and it is a real argument — the owner has looked
     at both and wants the line back, so the size difference is the price and it
     was named before this was built. The 19px count is UNTOUCHED, deliberately:
     shrinking it to make the row sit comfortably would be reversing a second
     decision nobody asked about, and it is one word to do later.

     flex:1 1 auto, so the caption takes what is left and the tabs (flex:none)
     are pushed to the right wall — the arrangement of 16 Aug. THE WRAP IS THE
     FALLBACK AND IS DELIBERATELY KEPT: .rl-idx-head is still flex-wrap:wrap, so
     a column dragged narrow drops the tabs to their own line rather than
     crushing the caption. That is what makes this safe at the 300px the divider
     still allows.

     THE padding-top WENT WITH THE LINE. It existed to push a caption sitting
     ABOVE the tabs down toward them; beside them the head's own
     align-items:center is what lines the two up, and the padding would push the
     caption off that centre. Its two short-window overrides went with it.

     AND IT IS BLACK. B1 is "all of it black" — the caption, the counts and the
     words. This is a DELIBERATE EXCEPTION to the four-shades rule (primary is
     14px and up; the secondary shade is where 11-13px lives), taken knowingly
     and scoped to this one row: the owner was shown B3, which keeps the caption
     and the small word grey and blacks only the 19px count, and chose B1. Do
     not sweep this outward — the captions under a signpost are not the
     signpost, and a pass that took every mid-grey to primary was reverted once
     already for exactly that. */}
  .redline-page .rl-idx-k{flex:1 1 auto;min-width:0;font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.12em;
    color:var(--color-text)}
  .redline-page .rl-idx-n{flex:none;font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-title);
    letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--color-neutral-500);
    background:none;border:0;border-radius:var(--radius);padding:0;line-height:1.2}
  .redline-page .rl-idx-n.is-live{color:var(--accent-ink)}
  ${''/* Found while measuring the row (22 Aug 2026): the dark theme does not
     redefine the accent ramp, so accent-800 is a deep green sitting on an
     almost-black panel — 2.4:1, under any readable threshold, and the live
     count all but disappeared at night. The narrowed reviewer's head is the
     one place this count still draws, so it is the one place to fix. */}
  /* ---- WHOSE ASKS: THE THREE-WAY CUT ----
     A segmented control, not a dropdown, so all three answers and the live one
     are readable without opening anything — the difference between a filter you
     can forget you set and one you cannot.

     NO TRAY AT ALL, now that there is no band to sit it on. A tray is how you
     say "these three belong together" when they float on open ground; hung off
     the head's own rule they are already grouped by it, and a bordered tray
     inside a bordered head was one frame too many. The live cut is marked the
     way a tab is marked — a 2px accent underline overlapping the rule, so the
     hairline reads as the resting state of the control rather than as a
     separate line the control happens to sit near.

     THE TABS TAKE THEIR NATURAL WIDTH (flex:none, not flex:1). Stretched to
     thirds they read as three buttons; at their own width with a real gap they
     read as three labels, which is what a filter is.

     ONE LINE WITH THE CAPTION (owner-chose Option 1, 16 Aug 2026). This used
     to take a full line of its own (flex-basis:100%) under a caption AND a
     separate count — two rows saying one number twice. The separate count is
     gone wherever the tabs draw (All N is the count), the caption's flex:1
     pushes the tabs to the right wall, and the head is one ruled line. On a
     column too narrow for both, flex-wrap drops the tabs to a second line —
     the old arrangement, as the fallback rather than the rule. */
  ${''/* ---- THE COUNT IS THE MARKER (owner-chose Render B, 22 Aug 2026) ----
     Four renders were drawn for this row and this is the one taken. WHAT WAS
     WRONG: at 12px and 600 weight with an underline, the live cut and the two
     resting ones were nearly the same object, and the number — the thing a
     reader actually scans this row for — was set at opacity .62, which is
     about 2.5:1 on white and the faintest text on the column.

     SO THE NUMBER CARRIES THE STATE. Every count sits in its own square box:
     resting boxes are a hairline outline, the live one FILLS. The underline is
     gone entirely — the fill already says which cut is being read, and two
     marks for one fact is how they come to disagree.

     THE FILL IS accent-700, NOT --accent-solid, and the reason is measured
     rather than aesthetic: white on accent-600 is 3.74:1, under the 4.5 a
     10.5px number needs, while accent-700 is 5.5:1 in the teal workspace and
     about 11:1 in the navy one. Both themes take the same fill for the same
     reason, so there is no dark override to keep in step.

     AND THE RESTING COUNTS GOT MORE LEGIBLE, not less: opacity .62 became a
     real ink (neutral-500), which is 4.8:1 on white and 7:1 in the dark.

     WHAT DID NOT CHANGE, because it is the safety of the control: three
     options and no more, every option showing its OWN count unmoved by the
     filter, and a row of choices rather than a dropdown. */}
  .redline-page .rl-fsegwrap{flex:none;display:flex;gap:26px;padding:0;background:none;border:0;
    border-radius:var(--radius)}
  ${''/* THE SIZE MOVED, THE DESIGN DID NOT (22 Aug 2026). The render bumps
         these to 14px; the Render B decisions taken six days earlier — the
         transparent underline that reserves the row's height, the hairline box
         round a resting count, the accent-700 fill on the live one — are the
         owner's own, chosen off four drawn options for measured contrast
         reasons, and were NOT part of what the render reversed. They stay. */}
  .redline-page .rl-fseg{flex:none;min-width:0;display:flex;flex-direction:column;align-items:flex-start;
    gap:1px;border:0;border-bottom:2px solid transparent;background:none;font:inherit;
    color:var(--color-text);padding:0 0 9px;margin-bottom:-1px;border-radius:var(--radius);cursor:pointer;
    white-space:nowrap;transition:color var(--dur-1),border-color var(--dur-1)}
  ${''/* ONE COLOUR DECLARATION FOR THE WHOLE TAB, and the number and the word
     INHERIT it. That is what makes B1 a two-line change rather than six: the
     resting state, the hover and the live state each set 'color' once on the
     button and both children follow. Give either child a colour of its own and
     the state stops reaching it — which is exactly how Render B's live count
     and its live word came to be set in two places. */}
  .redline-page .rl-fseg:hover{color:var(--accent-ink)}
  .redline-page .rl-fseg.on{background:none;color:var(--accent-ink);
    border-bottom-color:var(--accent-solid)}
  /* A borderless button gets no focus ring from the browser worth having. */
  .redline-page .rl-fseg:focus-visible{outline:2px solid var(--color-accent);
    outline-offset:2px;border-radius:var(--radius)}
  /* The count rides INSIDE its own tab: it is the thing that stops a filter
     hiding a change quietly, so it must be readable on the resting face too. */
  ${''/* ---- THE COUNT IS THE HEADLINE AND THE WORD IS ITS CAPTION ----
     Render B's own arrangement: the figure at 19px with the cut's name in
     11px underneath it. The box round each count is GONE and so is the fill on
     the live one — those were Render B-of-22-Aug's answer to a row where the
     number was the faintest thing on the column, and the number is now the
     largest thing on it, so a box round it is a second mark for a fact the size
     already carries. THE SAFETY PROPERTIES ARE UNTOUCHED, and they are the
     condition on redressing this control at all: three options and no more,
     every option showing its OWN count unmoved by the filter, and a row of
     choices rather than a dropdown.

     NO font-family HERE. It used to name --font-mono to keep the digits even;
     every face in this product resolves to Inter now, so the declaration said
     nothing, and font-variant-numeric is what actually lines the digits up. */}
  .redline-page .rl-fseg-n{flex:none;font-size:var(--t-page);font-weight:var(--w-strong);line-height:1.1;
    letter-spacing:-.01em;font-variant-numeric:tabular-nums;
    padding:0;background:none;border:0;border-radius:var(--radius)}
  .redline-page .rl-fseg-w{flex:none;font-size:var(--t-micro);font-weight:var(--w-strong);letter-spacing:.05em;
    line-height:1.35}
  /* MOUNTED, UNSEEN, AND STILL CLICKABLE. Not display:none — a hidden control
     is one the browser may refuse to focus or dispatch to, and Publish Round
     works by clicking this one. Taken out of the flow and out of the reader's
     way instead, the way a skip link is. */
  .redline-page .rl-sendslot-hidden{position:absolute;width:1px;height:1px;margin:-1px;padding:0;
    overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
  /* The reveal chip and the collapse chevron went with the fold they drove —
     the sidebar tabs are the one switch now, so their rules go too. */
  /* ---- THE ORIGIN FILTER ----
     A select at the head of the Tracked Changes panel. It wears the accent
     when it is actually narrowing the column: a filter that looks idle while
     hiding cards is how a change gets "lost". */
  /* The reviewer's folded-document notice. Reads as a note about the page, not
     as a warning: nothing is wrong, it is simply showing less on purpose. */
  .rl-rv-docnote{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px;
    padding:var(--s-2) var(--s-3);border-radius:var(--radius);font-size:var(--t-meta);line-height:1.5;
    border:1px dashed var(--color-divider);background:var(--color-bg);color:var(--color-neutral-700)}
  .rl-rv-docnote span{flex:1;min-width:0}
  .rl-rv-docnote button{flex:none;font:inherit;font-size:var(--t-label);font-weight:var(--w-title);cursor:pointer;
    border-radius:var(--radius);padding:3px 10px;border:1px solid var(--color-divider);
    background:var(--color-surface);color:var(--accent-ink)}
  .rl-rv-docnote button:hover{border-color:var(--accent-ink)}
  .redline-page .rl-sendslot:empty{display:none}
  /* ---- THE SEND SLOT GETS ITS OWN LINE ----
     #nego-send is hidden on this page (the design carries that act in the page
     header as Publish Round), but the sentence underneath it — "Held on this
     page until you send. Nothing has reached <them> yet." — is not, and it is
     worth keeping: it is the only thing on the screen that says an unsent draft
     exists. margin-left:auto put that whole sentence on the title's row, where
     it squeezed "Tracked Changes" the moment there was a draft to describe.
     flex-basis:100% breaks it onto a line of its own instead. */
  .redline-page .rl-sendslot{flex-basis:100%;margin-left:0}
  /* The slot's contents come from the room, where they sit at the foot of a
     scrolling index and earn a rule and 9px of air above them. Here they are
     already a separate row under a border, so the room's spacing doubles the
     gap — and the rule itself is drawn in --n-line, a room token that does not
     resolve on this page, so it was never painting anything anyway. */
  .redline-page .rl-sendslot .nego-index-send{margin-top:0;padding-top:0;border-top:0}

  /* ---- THE NOTES, INSIDE THE CARD THEY ARE ABOUT ----
     What the Discussion column's thread rules used to dress. The column is
     gone (see redlinePanesHtml); the conversation reads on the change. It is
     the last block in an open card, under a dashed rule, so a card being
     skimmed reads as wording-then-verbs and a card being worked on carries the
     argument as well. */
  .redline-page .rl-cnotes{margin-top:var(--s-3);border-top:1px dashed var(--color-divider);padding-top:10px}
  .redline-page .rl-cnotes-k{font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.08em;
    color:var(--color-neutral-400)}
  /* Long sentences wrap inside the card, and so does a long unbroken run — a
     URL or a word typed without spaces would otherwise set the card's width
     and push the column wider than its pane. min-width:0 on the author cell
     for the same reason: a flex child will not shrink below its content
     without it, so the timestamp was the first thing to go. */
  .redline-page .rl-cnote{margin-top:var(--s-2);min-width:0;padding:var(--s-2) 10px;border-radius:var(--radius);
    background:var(--color-bg);border:1px solid var(--color-divider)}
  /* A message that went to the other side wears the steel wash, so the two
     kinds are tellable apart at a glance in a thread that mixes them. */
  .redline-page .rl-cnote.is-shared{background:var(--st-steel-bg);border-color:var(--st-steel-line)}
  /* ---- A LONG NOTE FOLDS TO THREE LINES ----
     The card's height belongs to the change, not to the longest paragraph
     anybody pasted under it. The toggle under a clamped note is the only way
     it opens, and it is a class flip, never a repaint. */
  .redline-page .rl-cnote p.rl-cnote-clamp{display:-webkit-box;-webkit-line-clamp:3;
    -webkit-box-orient:vertical;overflow:hidden}
  .redline-page .rl-cnote-more{display:block;margin-top:var(--s-1);border:0;background:none;padding:0;
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);color:var(--accent-ink-700);cursor:pointer}
  .redline-page .rl-cnote-more:hover{text-decoration:underline}
  /* ---- THE BUTTON AND THE PROMISE FOLLOW THE SWITCH ----
     Each carries both faces; the pressed side of the visibility switch decides
     which one shows. Both stay in textContent, which is what the tests read. */
  .redline-page .rl-cnotes .rl-when-sh{display:none}
  .redline-page .rl-cnotes:has(.v-sh[aria-pressed="true"]) .rl-when-sh{display:inline}
  .redline-page .rl-cnotes:has(.v-sh[aria-pressed="true"]) .rl-when-int{display:none}
  .redline-page .rl-cnote-top{display:flex;align-items:baseline;gap:7px;
    font-size:var(--t-meta);margin-bottom:2px;color:var(--color-neutral-400)}
  .redline-page .rl-cnote-top b{min-width:0;overflow-wrap:anywhere;font-weight:var(--w-strong);color:var(--color-neutral-600)}
  .redline-page .rl-cnote-int{margin-left:auto;flex:none;border:1px solid var(--color-divider);
    border-radius:var(--radius);padding:1px 7px;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-500)}
  .redline-page .rl-cnote p{margin:0;font-size:var(--t-body);line-height:1.55;color:var(--color-neutral-700);
    white-space:pre-wrap;overflow-wrap:anywhere}
  .redline-page textarea.rl-cnote-in{width:100%;margin-top:9px;border:1px solid var(--color-divider);
    border-radius:var(--radius);padding:var(--s-2) 10px;font:inherit;font-size:var(--t-body);line-height:1.5;
    color:inherit;background:var(--color-surface);outline:none;box-sizing:border-box}
  .redline-page textarea.rl-cnote-in:focus{border-color:var(--color-accent-500)}
  .redline-page .rl-cnote-foot{display:flex;align-items:center;gap:9px;margin-top:7px}
  .redline-page .rl-cnote-add{flex:none;border:1px solid var(--color-divider);border-radius:var(--radius);
    background:var(--color-surface);padding:5px var(--s-3);font:inherit;font-size:var(--t-body);font-weight:var(--w-body);
    color:var(--color-neutral-700);cursor:pointer}
  .redline-page .rl-cnote-add:hover{border-color:var(--color-neutral-400);color:var(--color-text)}
  /* The promise under the button. It is the whole of what this composer is,
     so it is drawn beside it rather than in a tooltip. */
  .redline-page .rl-cnote-hint{font-size:var(--t-meta);color:var(--color-neutral-400);min-width:0}
  /* The shared composer look, repeated inside this page's own stylesheet
     because the workbench also mounts as an EMBED on the counterparty portal,
     which does not carry the shell's head. Same declarations as index.html. */
  .redline-page textarea.chat-field{resize:none;overflow-y:auto;max-height:7.5em;line-height:1.5;
    white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;box-sizing:border-box}
  .redline-page .nego-visswitch{display:flex;gap:var(--s-1);margin-bottom:6px}
  .redline-page .nego-visswitch button{border:1px solid var(--color-divider);background:var(--color-surface);
    border-radius:var(--radius);padding:3px var(--s-2);font:inherit;font-size:var(--t-label);font-weight:var(--w-strong);cursor:pointer;
    color:var(--color-neutral-600)}
  .redline-page .nego-visswitch button[aria-pressed="true"]{background:var(--accent-fill);color:#fff;
    border-color:var(--accent-solid)}
  /* ---- TWO PANES AND A HANDLE ----
     The twelve-column deal is gone: the document takes the left pane (two
     thirds by default, the Doc tab's own split) and everything else lives in
     ONE right-hand card. The columns are set in pixels by rlLayoutResizer —
     the same fraction-persisted drag the Doc tab uses — and this rule is the
     resting state before the first measure and the fallback where measuring
     is impossible.

     minmax(0,·) on both tracks, not fr alone: a grid column holding a
     contract will not otherwise shrink below its longest unbroken line, and
     the sidebar gets pushed off the row instead of the text wrapping. */
  ${''/* THE FALLBACK COLUMNS ARE THE RESTING SPLIT, NOT A RATIO. rlLayoutResizer
         writes pixels over these the moment it runs, but a mount it has not
         reached yet — the counterparty's own page, the first frame of a paint —
         drew a 2:1 ratio while the owner's bench opened at a fixed 460px
         change column. Two seats, two widths, on markup whose whole claim is
         that they measure alike (parity-verify). Same number, both places. */}
  .redline-page .rl-grid{flex:1;min-height:0;position:relative;display:grid;gap:14px;
    grid-template-columns:minmax(0,1fr) 460px;align-items:stretch;
    /* ---- CLIP, NOT HIDDEN, AND THAT IS WHAT STOPPED THE PAGE SHAKING ----
       (owner-reported 16 Aug 2026: "the page shakes rather than have a smooth
       transition".) Reproduced and MEASURED before it was touched: with the
       clause panel parked off the right edge the grid's scrollWidth was 2008
       against a clientWidth of 1462 — 546px of overflow nobody could see,
       because overflow:hidden shows no bar. But hidden still makes a SCROLL BOX,
       a scroll box can be scrolled by the browser: moving focus to the panel's
       close button, which happens at the instant it opens and while it is still
       parked, made Chrome scroll the grid sideways to reveal it — dragging the
       contract and the change column bodily left, then snapping them back as
       the slide finished. That is the shake, and it was never the transition.

       overflow:clip clips identically and creates NO scroll box at all, so there is
       nothing left to scroll. The focus call asks for preventScroll besides —
       two independent answers, because this is the kind of fault that comes
       back through a door nobody remembered. The queue never showed it: it
       parks off the LEFT edge, and negative overflow adds no scrollWidth. */
    overflow:clip}
  /* ...and it has to be written at THIS weight to land. The engine declares
     #nego-root .nego-work{overflow:hidden} and the grid wears both classes, so
     an id-scoped rule outranks the plain one above and the clip was silently
     ignored - measured, the computed value stayed hidden. Written against the
     same id plus the class it also carries, which beats it on specificity
     rather than on sheet order (not in this file's favour; see the note above
     .rl-paper). */
  .redline-page #rl-grid.nego-work{overflow:clip}

  /* ---- THE QUEUE IS AN OVERLAY, NOT A COLUMN (owner-asked, 12 Aug 2026) ----
     It used to be a third grid track — about 300px of it — and the comment that
     stood here argued for that: "a grid column rather than an overlay so it
     scrolls and stacks with the panes instead of floating over the contract".
     That has been overruled. The complaint was the one the argument could not
     answer: the queue was taking its width off the CONTRACT, which is the thing
     being judged, and its chevron only narrowed it to a rail that still held a
     track. Nothing but closing it gave the width back.

     SO IT USES THE ACTIVITY PANEL'S MECHANISM, not a second one invented here:
     off-screen by a transform, over a dimmed scrim, dismissed by the scrim, by
     Escape or by the control that opened it. Nothing behind it moves — the grid
     is two tracks again and never changes.

     IT SLIDES FROM THE LEFT, for two reasons. The queue has always been the
     left-hand column and is read first, so bringing it in from the right would
     move a thing the reader knows to the opposite side of the page. And the
     right-hand edge is already spoken for: the floating notices stack sits at
     bottom-right and Jambo launcher beside it, and a panel arriving over
     both is a panel that covers the two controls a reader reaches for while
     they work.

     ---- AND IT IS ANCHORED TO THE PAGE, NOT TO THE WINDOW (owner-asked,
     12 Aug 2026). It was pinned to the viewport's own left edge, which is not
     this page's edge: the sidebar and the shell's gutter sit between them, so
     the panel and its door arrived on top of the app's furniture rather than
     against the surface they belong to.

     THE WALL IS .rl-grid, which is position:relative already (the resizer
     needs it) and is the nearest positioned ancestor of both — so absolute
     lands them on the working area's own left border: below the toolbar, down
     to the foot of the page, flush with where the contract begins. That is the
     page's inner left edge on the bench, on the contract tab's embed and on
     the counterparty's page alike — each one against ITS OWN wall, which is
     what a window-anchored panel could never do for a mount that is not
     full-screen. .redline-page is positioned too (see FOCUS MODE above); the
     grid simply wins, and it is the better of the two. */
  .redline-page .rl-queue{
    position:absolute;left:0;top:0;bottom:0;z-index:56;
    width:min(320px,88vw);min-width:0;border-radius:var(--radius);
    border:0;border-right:1px solid var(--color-divider);
    box-shadow:var(--shadow-lg);
    transform:translateX(-105%);
    /* HIDDEN WHILE SHUT, and that is not belt-and-braces. Parked off the
       WINDOW's edge there was nothing left to see; parked off the PAGE's edge
       it sits over the sidebar — on screen, in the way, and still tabbable.
       visibility takes it out of sight and out of the tab order. It is
       switched with no delay on the way IN so the slide is still watched, and
       only after the slide on the way out. */
    visibility:hidden;
    transition:transform var(--dur-3) cubic-bezier(.22,.61,.36,1),visibility 0s linear var(--dur-3);
  }
  .redline-page .rl-queue.is-open{transform:none;visibility:visible;
    transition:transform var(--dur-3) cubic-bezier(.22,.61,.36,1),visibility 0s}
  .redline-page .rl-q-scrim{
    position:fixed;inset:0;z-index:55;
    background:color-mix(in srgb,#020617 45%,transparent);
    opacity:0;pointer-events:none;transition:opacity var(--dur-3);
  }
  .redline-page .rl-q-scrim.is-open{opacity:1;pointer-events:auto}
  /* Motion is a preference. With it reduced the panel still arrives; it stops
     sliding. Same rule the Activity panel carries. */
  @media (prefers-reduced-motion:reduce){
    .redline-page .rl-queue{transition:none}
    .redline-page .rl-q-scrim{transition:none}
  }
  /* ---- THE CLAUSE PANEL IS THE CARDS COLUMN ----
     Owner-asked, 16 Aug 2026: "Stop it at the cards column so no words are
     covered. End at cards column but also in the position where you can expand
     it and minimize right to left with the cards and the contracts using the
     divider feature already available."

     ---- IT HAS NO WIDTH OF ITS OWN, AND THAT IS THE WHOLE DESIGN. It shipped
     with a number (520px), then with a proportion (48%), and both were the same
     mistake in different clothes: a second opinion about how wide the right of
     this page should be, standing beside the one the reader already sets with
     the divider. Two opinions drift. So the panel is placed in the grid's
     SECOND TRACK — grid-column 2, grid-row 1, inset to it — and takes whatever
     the cards column currently is. Absolutely-positioned children of a grid
     container are laid out against the grid AREA they name, so this needs no
     JavaScript and there is nothing to keep in step: drag the divider and the
     panel is already the new width, in the same frame as the contract.

     THREE THINGS FALL OUT OF IT, all of them things that were separately wrong:
     · NO WORD OF THE CONTRACT IS EVER COVERED. Its left edge is the divider.
     · THE CLAUSE PILLS STAY IN THE CLEAR, so pressing another clause's Edit
       swaps the panel straight to it. Before this the pills were under the
       panel and switching clauses meant closing first.
     · IT INHERITS THE DIVIDER'S OWN LIMITS (RL_LEFT_MIN / RL_RIGHT_MIN, and the
       amber grip that says so), so it can be neither squeezed to a sliver nor
       widened until the contract is unreadable. One control, one set of rules.

     ---- AND THERE IS NO SCRIM (owner-reported 16 Aug 2026: keep the contract
     visible, "it has to remain active"). A dimmed backdrop is right for the
     queue, which is a reading order you step through; it is wrong here, where
     the whole point is reading the panel AGAINST the wording it is about. The
     contract stays lit, stays scrollable, and stays pressable — so the pill is
     also still a way to close it, and the panel simply stays where you put it
     until you close it (the card pop-out's own rule).

     visibility follows the queue's delay rule: parked off the track's edge it
     would still be on screen and still tabbable. */
  .redline-page .rl-cp{
    position:absolute;grid-column:2;grid-row:1;
    inset:0;width:auto;min-width:0;z-index:56;border-radius:var(--radius);
    border:0;border-left:1px solid var(--color-divider);
    box-shadow:var(--shadow-lg);
    display:flex;flex-direction:column;
    transform:translateX(100%);
    visibility:hidden;
    transition:transform var(--dur-3) cubic-bezier(.22,.61,.36,1),visibility 0s linear var(--dur-3);
  }
  .redline-page .rl-cp.is-open{transform:none;visibility:visible;
    transition:transform var(--dur-3) cubic-bezier(.22,.61,.36,1),visibility 0s}
  @media (prefers-reduced-motion:reduce){
    .redline-page .rl-cp{transition:none}
  }
  .redline-page .rl-cp-head{display:flex;align-items:center;gap:var(--s-2);flex:none;
    padding:11px var(--s-3);border-bottom:1px solid var(--color-divider)}
  ${''/* ---- HISTORY | + NOTES ----
     Dressed like the toolbar's reading segments — one look for one kind of
     control — and pushed right so it sits beside the ✕ (whose own order:2
     keeps it last). The conversation blocks are HIDDEN by the default face:
     one rule, one class, so the toggle costs a class flip and the one
     engine-wired composer stays alive in the DOM either way. */}
  ${''/* LAYOUT ONLY. The DRESS is the seat switch's own rule, which names this
         head beside .rl-actions — see there. Everything this class used to
         declare (the box, the ink, the 12px/700 buttons and the --nav-bg fill
         on the live half) is gone rather than overridden: a class that still
         dressed the control would be the second opinion that made the two
         disagree in the first place. */}
  .redline-page .rl-cp-segs{order:1;margin-left:auto;flex:none}
  .redline-page .rl-cp .rl-cnotes{display:none}
  .redline-page .rl-cp.rl-cp-notes .rl-cnotes{display:block}
  ${''/* ---- THE LADDER CHIP'S PANEL IS THE LADDER (Young reported it 15 Sep
     2026: "when I click on ladder, I also get the highlighted area ... I
     thought you are only supposed to get the ladder") ----
     ONE BUILD, TWO POSTURES. Every clause's whole body is already in the
     panel; narrowing it here rather than building a second panel is the same
     reasoning as is-open itself, and it means the chip's panel can never drift
     from the pencil's. What survives is the clause's NAME (a ladder has to say
     which clause it climbs) and the ladder with its own tail — the playbook,
     the figure, the notes — which is the 14 Sep artifact's ladder panel. The
     acts row goes with the rest: a panel offering no wording to act on must
     not draw the verbs that act on it. Named by the four modifier classes
     rather than by position, so a section added above or below is hidden or
     kept on purpose and never by accident. */}
  .redline-page .rl-cp.is-ladder .rl-cp-src > .rl-cp-sec:not(.rl-ladder-sec):not(.rl-pb-sec):not(.rl-fig-sec):not(.rl-notes-sec){display:none}
  .redline-page .rl-cp-label{margin:0;font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.06em;
    color:var(--color-neutral-600)}
  .redline-page .rl-cp-min{order:2;margin-left:auto;border:0;background:transparent;
    line-height:1;color:var(--color-neutral-600);cursor:pointer;padding:0;display:inline-grid;place-items:center;
    width:var(--ctl-h-sm);height:var(--ctl-h-sm);border-radius:var(--radius)}
  .redline-page .rl-cp-min:hover{color:var(--color-text)}
  ${''/* The body alone takes the panel's own type preference (rlCpSetType) —
     zoom, the sheet's established mechanism, so everything inside scales
     together and the head's controls stay controls. */}
  .redline-page .rl-cp-body{flex:1;min-height:0;overflow-y:auto;padding:var(--s-3) 14px 22px;
    zoom:var(--cp-zoom,1)}
  ${''/* The stepper sits with the segs on the head's right; the head wraps
     rather than clipping on a narrow column. Its readout is its OWN class —
     .rl-type-out belongs to the DOCUMENT stepper and is repainted with the
     document's px. */}
  .redline-page .rl-cp-head{flex-wrap:wrap}
  .redline-page .rl-cp-type{order:1}
  .rl-type-step .rl-cp-type-out{min-width:34px;text-align:center;font-family:var(--font-mono);
    font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700)}
  ${''/* Preview cards: the counterparty view draws their seat's verbs DEAD —
     see redlineChangeCardsHtml's previewSeat. The tab row's own dead rule is
     scoped to the tab row, so the cards need their own. */}
  .redline-page .rl-card [data-rl-dead]{opacity:.45;cursor:not-allowed}
  /* ---- THE FRONT MATTER IS A REGION WITH ONE CONTROL ----
     (owner-ruled 28 Aug 2026.) The pencil sits at the region's top right,
     exactly where every clause's does, and it is the ONLY thing added to the
     paper — no band, no caption, no box. The row reserves no height of its own:
     the pencil is hover-only like the clause's, so on a resting page the front
     matter is drawn exactly as it always was.
     The is-changed class borrows the clause's own red margin rule rather than
     inventing a second mark for "this has been argued over".
     NO BACKTICKS IN THIS FILE'S COMMENTS — it returns CSS from a JS template
     literal, so a pair of them ends the string and EVALUATES what is between.
     Caught here for the fourth time; f236 is the net. */
  .redline-page .rl-front{position:relative}
  .redline-page .rl-front-top{line-height:0}
  .redline-page .rl-front.is-changed::after{content:''; position:absolute;
    top:0; bottom:0; left:-18px; width:3px; border-radius:0; background:var(--danger)}
  .redline-page .rl-cp-clname{margin:0 0 var(--s-3);font-family:var(--font-heading);
    font-size:16px;font-weight:var(--w-title);color:var(--color-text)}
  /* ---- THE CLAUSE'S NAME WHILE IT IS BEING TYPED IN ----
     The SAME name in the same place, wearing the dashed frame this product
     uses for an editable region on the paper (the owner's 26 Aug ruling: a very
     light almost dotted line, and nothing that reads as a form field). It adds
     no colour, no fill and no size of its own, so the name does not move or
     change weight when the box opens — only the frame arrives, and an OUTLINE
     takes no space, so nothing under it shifts either. */
  ${''/* AND ON 15 SEP 2026 THE FRAME WENT HERE TOO (Young ruled it of the
         clause editor: "I do not want to have the dotted line or any line
         around a clause when I go to edit"). The same mark, the same act, on
         the other surface that offers it - a rule taken on one screen and
         left on the other is how two screens come to disagree about what the
         product does. The caret is what says you are in it; the note above
         still holds and is why taking this costs nothing. */}
  .redline-page .rl-cp-clname.nego-name-edit:focus{box-shadow:none;outline:none}
  .redline-page .rl-cp-sec{margin:0 0 18px}
  /* ---- THE THINGS THAT POINT AT SOMETHING ARE BLACK ----
     (owner-asked 16 Aug 2026: "the highlighted features that bring your
     attention to something should be in black font so it is not missed".)
     The section headings and the change id are the panel's signposts — the two
     things a reader scans for — and at neutral-600 they read as captions
     ABOUT the content rather than as the labels ON it. The explanatory lines
     under them stay grey, because those are the captions. */
  .redline-page .rl-cp-h{margin:0 0 var(--s-1);font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.06em;
    color:var(--color-text)}
  .redline-page .rl-cp-note,.redline-page .rl-cp-none{margin:0 0 var(--s-2);font-size:var(--t-body);
    color:var(--color-neutral-600)}
  .redline-page .rl-cp-stands{font-size:var(--t-card);line-height:1.65;color:var(--color-text);
    border-left:2px solid var(--color-divider);padding-left:10px}
  /* A row is one ask. The cap down its left edge is the CHANGE CARD's own side
     colour — teal ours, amber theirs — so the panel speaks the language the
     column beside it already speaks rather than inventing a second one. */
  .redline-page .rl-cp-row{display:flex;gap:var(--s-2);margin:0 0 10px}
  .redline-page .rl-cp-bar{flex:none;width:3px;border-radius:var(--radius);background:var(--color-divider)}
  .redline-page .rl-cp-row-us .rl-cp-bar{background:var(--color-accent-500)}
  .redline-page .rl-cp-row-them .rl-cp-bar{background:var(--st-amber-dot)}
  .redline-page .rl-cp-rowbd{min-width:0;flex:1}
  .redline-page .rl-cp-who{display:block;font-size:var(--t-meta);color:var(--color-neutral-600);
    margin-bottom:3px}
  /* The id, and only the id. The rest of the line — whose ask, where it stands,
     who from, when — is context and stays quiet; the handle you cite the change
     by is what must not be missed. */
  .redline-page .rl-cp-who b{color:var(--color-text)}
  /* The panel had its own copy of the plain-green rule while the paper still
     carried the convention. The paper does not any more (see .nego-ins), so the
     copy is gone: one fact, one rule. */
  .hb-cv-deal .rl-cp-src ins.hati-ins,.redline-page .rl-cp-src ins.hati-ins{font-weight:inherit}
  /* ---- THE LAYERED REDLINE: colour says who, the line says what (13 Sep 2026) ----
     Their marks amber, ours the accent — the notes rooms' own convention — and
     a deletion of ours inside an insertion of theirs is drawn nested: their
     tint kept, our strike over it. Scoped to the two sheets so the utility
     classes on every mark lose the fight by specificity, never by order. */
  /* ---- THE FILL MEANS ARRIVING, AND NOTHING ELSE (Young ruled 15 Sep 2026:
       "still cross the words you are proposing to delete but do not have the
       blue or yellow highlight on them. Leave the blue or yellow highlight only
       on the added words") ----
       Colour still says WHO and the line still says WHAT; what moves is the
       FILL, which both halves of a change used to wear and which is the loudest
       thing on the page. With it on the insertion alone the eye lands on the
       words that would end up in the contract, and a screen of struck wording
       stops competing with the one sentence arriving inside it.

       A DELETION STATES transparent RATHER THAN SAYING NOTHING, and the word is
       written plain here because a BACKTICK inside a comment inside a template
       literal evaluates what is between the pair — the standing rule, paid again
       while writing this very note. .nego-del is the unsided mark's own rule and
       carries --n-del-bg at (0,1,0); merely dropping the background declaration
       from these (0,2,1) rules would have let that red fill back through on
       every struck run. Measured, not assumed. */
  .rl-doc del.rl-them,.nego-doc del.rl-them,.rl-cp-src del.rl-them,.rl-col del.rl-them,.pv-sheet del.rl-them{background:transparent;color:var(--rl-del-ink)}
  .rl-doc del.rl-us,.nego-doc del.rl-us,.rl-cp-src del.rl-us,.rl-col del.rl-us,.pv-sheet del.rl-us{background:transparent;color:var(--rl-del-ink)}
  .rl-doc ins.rl-them,.nego-doc ins.rl-them,.rl-cp-src ins.rl-them,.rl-col ins.rl-them,.pv-sheet ins.rl-them{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .rl-doc ins.rl-us,.nego-doc ins.rl-us,.rl-cp-src ins.rl-us,.rl-col ins.rl-us,.pv-sheet ins.rl-us{background:var(--st-green-bg);color:var(--accent-ink)}
  /* AN ADDED RUN IS UNDERLINED AND A STRUCK ONE IS STRUCK, so the colour can
     say WHO and the line still says WHAT (the artifact's grammar, 14 Sep 2026).
     Written on the sided classes only: a mark carrying neither side keeps the
     green/red it always had. */
  .rl-doc ins.rl-them,.rl-doc ins.rl-us,.nego-doc ins.rl-them,.nego-doc ins.rl-us,.rl-cp-src ins.rl-them,.rl-cp-src ins.rl-us,.rl-col ins.rl-them,.rl-col ins.rl-us,.pv-sheet ins.rl-them,.pv-sheet ins.rl-us{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px;text-decoration-color:currentColor}
  .rl-doc del.rl-them,.rl-doc del.rl-us,.nego-doc del.rl-them,.nego-doc del.rl-us,.rl-cp-src del.rl-them,.rl-cp-src del.rl-us,.rl-col del.rl-them,.rl-col del.rl-us,.pv-sheet del.rl-them,.pv-sheet del.rl-us{text-decoration:line-through;text-decoration-thickness:1.5px;text-decoration-color:currentColor}
  .rl-doc ins.rl-them>del.rl-us,.nego-doc ins.rl-them>del.rl-us,.rl-cp-src ins.rl-them>del.rl-us{background:transparent;color:var(--rl-del-ink)}
  .rl-doc ins.rl-us>del.rl-them,.nego-doc ins.rl-us>del.rl-them,.rl-cp-src ins.rl-us>del.rl-them{background:transparent;color:var(--rl-del-ink)}
  ${''/* a colleague's open suggestion: our ink, no wash, a DASHED underline —
         told apart from our own draft's solid mark on the paper (round 9) */}
  .rl-doc .rl-sg-marks ins.rl-us,.nego-doc .rl-sg-marks ins.rl-us{background:transparent;text-decoration-style:dashed;text-decoration-thickness:1.5px;text-underline-offset:3px}
  .rl-repl-on{font-size:var(--t-label);color:var(--color-neutral-600);margin:6px 0 0;font-style:italic;line-height:1.45}
  .redline-page .rl-cp-wd{font-size:var(--t-card);line-height:1.6;color:var(--color-text)}
  .redline-page .rl-cp-why{display:block;margin-top:var(--s-1);font-size:var(--t-body);font-style:italic;
    color:var(--color-neutral-600)}
  .redline-page .rl-cp-acts{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s-2)}
  .redline-page .rl-cp-acts .rl-cp-h{flex-basis:100%}
  /* THE PANEL'S OWN BUTTONS ARE NOT THE SHEET'S FURNITURE — their own class,
     not .rl-tool (see the note beside them). Same colours, because they are the
     same two acts; fixed sizes, because the panel is not the document and does
     not follow the reader's document type. */
  .redline-page .rl-cp-act{border:1px solid var(--color-divider);background:var(--color-surface);
    border-radius:var(--radius);padding:5px var(--s-3);font:inherit;font-size:var(--t-body);font-weight:var(--w-strong);
    line-height:1.6;color:var(--color-neutral-600);cursor:pointer;white-space:nowrap;
    box-shadow:0 1px 2px rgba(15,23,42,.08);
    transition:border-color var(--dur-1),color var(--dur-1),background var(--dur-1)}
  .redline-page .rl-cp-act:focus-visible{outline:2px solid var(--accent-solid);outline-offset:1px}
  ${''/* The ＋ wears the nav's colour for the same reason the Edit pill does —
     they are the same act's two doors, and both follow the theme through
     --nav-bg (dark green workspace → dark green, blue → navy). */}
  ${''/* ---- THE + IS AN ORDINARY BUTTON (owner-asked 25 Aug 2026: "The
         propose new wording should resemble the normal buttons but edit with
         copilot to remain the same") ----
         It was a filled block in --nav-bg — the SIDEBAR's deep green, which is
         a navigation colour and read as the loudest object in the panel. It
         takes .ui-btn's own face now: no fill, the platform's button edge, the
         accent ink that has a dark answer. Fifth time a filled face has come
         off on this owner's ask; the pattern is settled.
         THE HEIGHT IS DELIBERATELY NOT TOUCHED. .ui-btn is 28px and these are
         34; Edit with Copilot sits beside this one and was asked to stay
         exactly as it is, so matching the platform's box here would leave the
         pair 6px apart, which reads as a mistake. The FACE is what was
         reported and the face is what changed. */}
  .redline-page .rl-cp-act.rl-cp-act-new{background:transparent;
    border-color:var(--btn-edge);color:var(--accent-ink)}
  .redline-page .rl-cp-act.rl-cp-act-new:hover{
    background:color-mix(in srgb,var(--accent-solid) 10%,transparent);
    border-color:var(--accent-solid)}
  .redline-page .rl-cp-hint{flex-basis:100%;margin:6px 0 0;font-size:var(--t-meta)}
  /* .rl-cp-ai-note is RETIRED (19 Aug 2026) — Jambo is a BUTTON in this
     panel again, see the note beside it. The words-without-a-pill were right
     while the paper still offered a highlight menu of its own; with that off,
     the one Jambo on this page had to be pressable. */
  /* Reopen, on a settled ask in the History. Edit's own quiet clothes, as it
     wore in the tag reveal it moved from — nothing about changing your mind
     should shout louder than the record it sits in. */
  .redline-page .rl-cp-act-row{margin-top:6px}
  .redline-page .rl-cp-reopen{border:1px solid var(--color-divider);background:var(--color-surface);
    border-radius:var(--radius);padding:3px 10px;font:inherit;font-size:var(--t-label);font-weight:var(--w-strong);
    color:var(--color-neutral-600);cursor:pointer}
  .redline-page .rl-cp-reopen:hover{border-color:var(--accent-solid);color:var(--color-text)}
  /* ---- THE PANEL IS WHERE YOU WRITE (owner-asked 16 Aug 2026) ----
     The engine's editor opens here on the "As it stands" block, so every rule
     it already carries applies unchanged. What it needs from this panel is
     room and a scale.

     --doc-scale IS PINNED TO 1 and that is load-bearing. Every piece of the
     editor's furniture was taught to scale on --doc-scale (15 Aug 2026, the
     third report of one fault), and --doc-scale is written on the .redline-page
     ROOT by the reader's document-type stepper. Inside the panel that would be
     the panel's toolbar and its Save button following a setting about the
     CONTRACT's type — a control shrinking because somebody made the paper
     smaller. The paper scales; the panel does not. */
  .hb-cv-deal .rl-cp-src,.redline-page .rl-cp-src{--doc-scale:1}
  .hb-cv-deal .rl-cp-src .nego-editing,.redline-page .rl-cp-src .nego-editing{border:1px solid var(--accent-solid);border-radius:var(--radius);
    padding:9px 11px;min-height:120px;font-size:var(--t-card);line-height:1.65;
    background:var(--color-surface);color:var(--color-text);outline:none}
  .hb-cv-deal .rl-cp-src .nego-editing.is-review,.redline-page .rl-cp-src .nego-editing.is-review{border-color:var(--color-divider);
    background:var(--color-neutral-50)}
  .hb-cv-deal .rl-cp-src .nego-fmt-bar,.redline-page .rl-cp-src .nego-fmt-bar{margin-bottom:6px}
  .hb-cv-deal .rl-cp-src .nego-reason,.redline-page .rl-cp-src .nego-reason{display:block;margin-top:9px}
  .hb-cv-deal .rl-cp-src .nego-edit-bar,.redline-page .rl-cp-src .nego-edit-bar{margin-top:9px}
  /* While the panel is being written in, the ＋ that opened it stands down: it
     is a door the reader is already standing in, and pressing it again would
     be refused in silence (the handler returns on an open bar). */
  .hb-cv-deal .rl-cp-src.is-editing .rl-cp-acts,.redline-page .rl-cp-src.is-editing .rl-cp-acts{display:none}
  .redline-page .rl-cp-act.rl-cp-act-ai{background:#f5f3ff;border-color:#ddd6fe;color:#5b21b6}
  .redline-page .rl-cp-act.rl-cp-act-ai:hover{background:#ede9fe;border-color:#7c3aed}
  ${''/* ---- A DEAD DOOR MAY NOT KEEP COPILOT'S COLOUR ----
       The two doors this marks are the loudest controls in their rows — the
       card's verb and the panel's act both wear the violet this product uses
       for Copilot — and violet on a button nobody can press reads as live.
       MEASURED: the general .redline-page button.is-locked rule scores (0,2,1)
       and both of theirs score (0,4,1) and (0,3,1), so it lost the cascade and
       looked perfectly correct in the source — this page's own most repeated
       visual defect.

       THE FIX IS SCOPE, NOT WEIGHT: each override matches its own rule's
       specificity and sits later in the sheet, so it wins with nothing
       shouted. Never !important, which wins this fight and hides the next. */}
  .redline-page .rl-card-d .rl-card-verbs button.is-locked{color:var(--color-neutral-600)}
  .redline-page .rl-cp-act.rl-cp-act-ai.is-locked{background:transparent;
    border-color:var(--color-divider);color:var(--color-neutral-600)}
  /* ---- AND THE SCORE SURVIVES THE CLOSE ----
     The folded rail's whole justification was that "2 of 7 decided" stayed
     legible at 34px, so reopening was never a guess. An overlay that simply
     shut would have taken that away — so the score moves onto the door. A tab
     on the page's own left border wall, vertically centred, reading downwards
     and carrying the caption and the two numbers: the way back in, and the
     reading, in one control.

     It is built inside redlinePanesHtml rather than on the workbench toolbar,
     which is what makes it reach every mount — the owner's bench, the contract
     tab's embed and the COUNTERPARTY's page, which renders these panes and has
     no toolbar of its own.

     ---- IT IS A TAB ON THE PAGE'S OWN BORDER WALL, AND IT READS DOWNWARDS
     (owner-asked, 12 Aug 2026). Two things changed together and they are one
     decision. It is ABSOLUTE, so it sits against this page's inner left border
     rather than against the window's — see the panel above. And it is VERTICAL:
     a horizontal pill on the wall of a page has to eat into the contract's
     width to carry its caption, while a tab turned on its side costs the page
     nothing but its own thickness. writing-mode is what turns it; in a vertical
     writing mode a flex row runs top-to-bottom on its own, so the caption and
     the score stack down the wall with no second rule.

     AND IT SURVIVES FOCUS MODE. There used to be a rule hiding it there, from
     when it rode the window's edge and read as app furniture. It is part of the
     page now, and focus mode is the mode in which a reader is working THROUGH
     the round — the one place the reading order matters most. Hidden, the queue
     was unreachable in it, which is the fault. */
  /* ---- THE LABEL DOES NOT WRAP, AND THE STRIP IS SHORTER (owner-reported
     24 Aug 2026: "the highlighted words in this rounds queue should not wrap
     text and the strip should be shorter") ----
     In a vertical writing mode the LINE runs down the page, so the label broke
     into two columns of text and the strip grew a second track to hold them.
     white-space:nowrap keeps it to one, which is most of the height back on its
     own; the padding and the gap come down with it. */
  .redline-page .rl-q-tab{
    position:absolute;left:0;top:50%;transform:translateY(-50%);z-index:54;
    writing-mode:vertical-rl;white-space:nowrap;
    display:flex;align-items:center;gap:6px;
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);cursor:pointer;
    padding:9px 6px 9px 5px;border:1px solid var(--btn-edge);border-left:0;
    border-radius:var(--radius);background:var(--color-surface);color:var(--color-text);
    box-shadow:var(--shadow-md);transition:background var(--dur-1),padding var(--dur-1);
  }
  /* Outward, away from the wall — padding-left would push it INTO the page's
     border, which is the one edge it is fixed to. */
  .redline-page .rl-q-tab:hover{background:var(--color-neutral-100);padding-right:11px}
  .redline-page .rl-q-tab .rl-q-tab-k{
    font-size:var(--t-micro);white-space:nowrap;color:var(--color-quiet)}
  .redline-page .rl-q-tab .rl-q-tab-n{font-family:var(--font-mono);font-size:var(--t-label);
    font-weight:var(--w-title);color:var(--color-text)}
  /* The door is a door only while it is shut — with the panel open the panel's
     own close button and the scrim are the way out. */
  .redline-page .rl-queue.is-open ~ .rl-q-tab,
  .redline-page .rl-q-tab.is-open{display:none}
  /* ---- THE SIDE MARGINS ARE HALVED, AND THE LABEL IS THE STATUS WORD'S SIZE
     The clause name is what this column is for and it was the only thing on a
     row being squeezed: 12px of card padding plus 10px of row padding put 22px
     between the tick and the card's edge, twice over, on a 300px column. Both
     are halved (6 + 5 = 11px), the tick-to-name gap with them, and the name
     drops from 12.5px to the 10.5px the status word already uses — so the two
     read as one line rather than a heading and a footnote. All of it goes to
     the name. */
  .redline-page .rl-q-scroll{flex:1;min-height:0;overflow-y:auto;
    padding:var(--s-2) 6px var(--s-4);display:flex;flex-direction:column}
  /* The head does not scroll. The score used to sit at the foot of the
     scroller, which meant that on a busy negotiation — the only kind where it
     matters — it scrolled away behind the rows it was counting. */
  .redline-page .rl-q-head{position:relative;flex:none;padding:14px 10px 10px;
    border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-q-label{margin:0 26px var(--s-2) 0;font-size:var(--t-micro);font-weight:var(--w-title);
    color:var(--color-quiet)}
  /* ---- THE CLOSE ----
     Same corner the fold chevron used, same id, and it is now what it always
     looked like: the way out of the panel. */
  .redline-page .rl-q-min{position:absolute;top:9px;right:6px;width:22px;height:22px;
    display:grid;place-items:center;padding:0;border:0;border-radius:var(--radius);background:none;
    color:var(--color-neutral-500);cursor:pointer;transition:background var(--dur-1),color var(--dur-1)}
  .redline-page .rl-q-min:hover{background:var(--color-neutral-100);color:var(--color-text)}
  /* The stacked read-out belonged to the 34px rail, which no longer exists —
     the score reads on the door now (.rl-q-tab). Kept in the markup and unseen
     so the two numbers have exactly one source. */
  .redline-page .rl-q-mini{display:none}
  .redline-page .rl-q-bar{height:5px;border-radius:var(--radius);background:var(--color-neutral-200);overflow:hidden}
  .redline-page .rl-q-bar span{display:block;height:100%;border-radius:var(--radius);
    background:var(--accent-solid,var(--color-accent));transition:width var(--dur-3) ease}
  .redline-page .rl-q-row{display:flex;align-items:center;gap:4.5px;width:100%;text-align:left;
    font:inherit;font-size:var(--t-body);color:var(--color-text);cursor:pointer;background:none;
    border:1px solid transparent;border-radius:var(--radius);padding:var(--s-2) 5px;margin-bottom:2px}
  .redline-page .rl-q-row:hover{background:var(--color-neutral-100)}
  .redline-page .rl-q-k{flex:1;min-width:0;font-size:var(--t-label);
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .redline-page .rl-q-st{flex:none;font-size:var(--t-label);font-weight:var(--w-strong)}
  /* The count chip appears only where a row stands for more than one change,
     so its absence is itself information: this row is one ask. */
  .redline-page .rl-q-n{flex:none;font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-title);
    background:var(--color-neutral-100);color:var(--color-neutral-600);
    border:1px solid var(--color-divider);border-radius:var(--radius);padding:0 6px}
  /* The mark column is a fixed width on every row, answered or not, so the
     clause names line up down the list instead of stepping in and out. */
  .redline-page .rl-q-mark{flex:none;width:14px;text-align:center;font-weight:var(--w-title);line-height:1}
  .redline-page .rl-q-row.is-done{color:var(--st-green-fg)}
  .redline-page .rl-q-row.is-done .rl-q-st{color:var(--st-green-fg)}
  .redline-page .rl-q-row.is-waiting{color:var(--color-neutral-400)}
  .redline-page .rl-q-row.is-waiting .rl-q-mark::before{content:"";display:block;
    width:8px;height:8px;margin:0 auto;border-radius:50%;background:var(--color-neutral-200);
    border:1px solid var(--color-neutral-400);opacity:.8}
  .redline-page .rl-q-row.is-held{color:var(--st-amber-fg)}
  .redline-page .rl-q-row.is-held .rl-q-st{font-size:var(--t-micro);}
  .redline-page .rl-q-row.is-held .rl-q-mark::before{content:"";display:block;
    width:8px;height:8px;margin:0 auto;border-radius:50%;background:var(--st-amber-dot);opacity:.6}
  /* TWO MARKS, TWO FACTS. The ring says WHERE YOU ARE and moves when you press
     a row; the amber dot and the word say WHAT IS NEXT and move only when a
     change is answered. Collapsing them into one mark is what made the
     highlight refuse to follow a press. */
  .redline-page .rl-q-row.is-sel{font-weight:var(--w-title);border-color:#33475c;
    background:color-mix(in srgb,#456a8f 9%,transparent)}
  .redline-page .rl-q-row.is-now .rl-q-st{color:var(--st-amber-fg);font-weight:var(--w-title)}
  .redline-page .rl-q-row.is-now .rl-q-mark::before{content:"";display:block;
    width:9px;height:9px;margin:0 auto;border-radius:50%;background:var(--st-amber-dot);
    box-shadow:0 0 0 3px color-mix(in srgb,var(--st-amber-dot) 22%,transparent)}
  .redline-page .rl-q-split{border:0;border-top:1px dashed var(--color-divider);margin:14px var(--s-1) var(--s-3)}
  .redline-page .rl-q-why{margin:0 var(--s-1);font-size:var(--t-label);line-height:1.5;color:var(--st-amber-fg)}
  .redline-page .rl-q-empty{margin:var(--s-1);font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-500)}
  /* The count reads under the bar it belongs to, in the head. */
  .redline-page .rl-q-foot{margin:6px 0 0;font-size:var(--t-label);color:var(--color-neutral-500)}
  .redline-page .rl-q-foot b{color:var(--color-text)}
  /* ---- THE SIDEBAR IS ONE COLUMN NOW ----
     It used to be one card with two faces — Tracked Changes or Discussion,
     switched by a pair of tabs, with data-rl-side-mode on the workbench root
     deciding which showed. The Discussion face is gone (see redlinePanesHtml)
     and the tabs, the tray they sat in and the exclusivity pair have gone with
     it. rlSideMode still answers, permanently, "changes", so an old root
     carrying the other value cannot hide this column. */
  .redline-page .rl-side{min-width:0}
  .redline-page #rl-changes-col{flex:1;min-height:0;display:flex;flex-direction:column}

  /* ---- THE COLUMN STANDS DOWN ON A READING (owner-asked 24 Aug 2026) ----
     On 'As agreed' and 'With changes' the paper is drawn without its marks, so
     nothing here may decide a change. The cards still DRAW, faded: the round's
     shape beside the clean wording is the reason for standing here at all.
     pointer-events:none is what actually refuses the press — an opacity alone
     is a dimmed control that still works, which is worse than no signal. The
     sentence above is a SIBLING of the pane rather than inside it, so it keeps
     its own pointer and its button is pressable. */
  .redline-page .rl-side.is-reading #rl-changes-col{
    opacity:.45;pointer-events:none;user-select:none;filter:grayscale(1)}
  .redline-page .rl-idx-reading{
    flex:none;display:flex;align-items:center;gap:10px;
    padding:9px 11px;margin:0 0 var(--s-2);
    background:var(--color-surface);border:1px solid var(--color-divider);
    font-size:var(--t-label);color:var(--color-neutral-600)}
  .redline-page .rl-idx-reading span{flex:1;min-width:0}
  .redline-page .rl-idx-reading button{
    flex:none;border:1px solid var(--color-divider);background:var(--color-surface);
    font:inherit;font-size:var(--t-label);font-weight:var(--w-title);padding:var(--s-1) 9px;cursor:pointer;
    color:var(--accent-ink,var(--color-accent-800))}
  .redline-page .rl-idx-reading button:hover{background:var(--color-neutral-100)}

  /* ---- A SHORT WINDOW SPENDS ITS HEIGHT ON THE WORK ----
     Placed AFTER the rules it argues with: these are the same two classes
     deep, so at equal specificity the later block wins and an earlier one is
     simply ignored — which is what happened the first time this was written.

     Measured on a 1080p laptop at 150% scaling (a 590px page): the change list
     was given 83px of height for a 110px card, so the reader saw a sliver of
     one decision. The shell, the tab strip and the heading are furniture; the
     list and the contract are the page. On a short window the furniture gives
     way. Nothing is hidden. */
  ${''/* The caption and the tabs carry their own vertical padding since B1
     (the caption's top, the tabs' bottom down to the rule), so trimming the
     HEAD alone no longer trims the head — both children have to give way with
     it or a short window pays 20px it has not got. */}
  @media (max-height:820px){
    .redline-page .rl-idx-head{padding:var(--s-1) var(--s-3) var(--s-2);gap:6px}
    .redline-page .rl-fseg{padding-bottom:6px}
    .redline-page .rl-paper{--rl-paper-pad:30px;padding:26px 30px 30px}
  }
  @media (max-height:680px){
    .redline-page .rl-idx-head{padding:2px var(--s-3) 6px;gap:5px}
    .redline-page .rl-fseg{padding-bottom:var(--s-1)}
    .redline-page .rl-paper{--rl-paper-pad:26px;padding:20px 26px var(--s-6)}
  }
  /* ---- THE HANDLE ----
     Absolutely positioned over the gap (rlLayoutResizer keeps its left edge
     on the split), the Doc tab's own grip. Hidden where the panes stack.

     ---- UNSCOPED SINCE 26 Aug 2026, BECAUSE IT HAS TWO HOMES ----
     The clause editor carries this same divider now, and its grid sits OUTSIDE
     .redline-page (only the paper inside that page is wrapped). Scoped, the
     second one would draw as an unstyled strip — the clothes-follow-the-builder
     fault, which this page has already paid for twice with .rl-segwrap.

     UNSCOPING DROPS SPECIFICITY AND THAT IS SAFE ONLY BECAUSE NOTHING COMPETES:
     the scoped rule is REPLACED rather than joined, so there is no second
     opinion left to lose a cascade fight to. The stacking rule below stays
     scoped on purpose — it is that page's own break, and the editor has its
     own at a different width. */
  .rl-resizer{position:absolute;top:0;bottom:0;left:66%;width:14px;z-index:6;
    cursor:col-resize;display:flex;align-items:center;justify-content:center;touch-action:none}
  .rl-resizer span{width:4px;height:72px;border-radius:var(--radius);
    background:var(--color-neutral-300);transition:background var(--dur-1)}
  /* At a limit: the grip goes amber so "it stopped" reads as a boundary rather
     than a broken control. */
  .rl-resizer[data-rl-at-limit] span{background:var(--st-amber-dot)}
  .rl-resizer:hover span,.rl-resizer[data-drag] span{
    background:var(--color-accent)}

  /* ---- THE CLAUSE TOOLBAR: AN OVERLAY, REVEALED ON HOVER ----
     The contract reads clean until the reader is over a clause; then the three
     verbs appear at its lower right corner.

     The history matters, because this rule has been wrong twice in opposite
     directions. It began as opacity:0-until-hover IN THE FLOW: invisible, but
     still occupying a measured 26px row under every clause, which was the
     empty vertical air a review rightly complained about. The fix made the
     tools permanently visible, which closed the gap and opened the opposite
     complaint: three buttons repeating under every clause is not a clean
     document.

     This version holds both requirements at once by taking the toolbar OUT of
     the flow. position:absolute costs zero height, so the clauses sit at
     their 16px gaps with nothing reserved; and because nothing is in the
     flow, revealing it moves nothing — no reflow under the pointer, no text
     jumping as the reader moves down the page.

     Revealed on :hover and on :focus-within, never on hover alone: a person
     tabbing through the page reaches the same verbs, and focusing one is
     itself what reveals the row it sits in. pointer-events is gated with the
     opacity so an invisible button can never swallow a click aimed at the
     text beneath it. */
  .redline-page .rl-clause{position:relative}
  /* ---- THE FURNITURE IS NOT THE CONTRACT ----
     The toolbar sits INSIDE the clause's box at opacity:0, and an invisible
     control is still selectable text: a drag that began above the first word
     and ended below the last swept "Add Note/Tag ✎ Direct Edit 🗑 Propose
     deletion" into the highlight, and the passage then matched nothing in the
     clause. The ask tag reads the same way — "#3 · Your ask · ✓ adopted" is the
     workbench talking about the clause, not wording anybody negotiated. Both
     are cut from the reading as well (see _NEGO_SEL_CHROME); this stops them
     joining the highlight in the first place, so what is highlighted on screen
     is what Jambo is asked about. */
  .redline-page .rl-asktag,.redline-page .nego-badge{
    -webkit-user-select:none;user-select:none}
  /* ---- THE CLAUSE TOOL ROW'S RULES LEFT WITH THE ROW (16 Aug 2026) ----
     .rl-tools / .rl-tool and their hover-reveal, is-editing and hover:none
     rules all stood here. The row is retired — no edits on the paper, all
     edits through the clause panel (owner-asked; see the note where the
     builder stood in redlineDocHtml) — and rules kept for elements nothing
     draws are how a dead control comes back through a door nobody remembered.
     .rl-cp-act in the panel carries the same colour families on its own
     class, which is why nothing else changed shade. */
  .redline-page .rl-btn-ghost{background:var(--color-neutral-100);color:var(--color-neutral-600)}
  .redline-page .rl-btn-ghost[aria-pressed="true"]{background:var(--accent-fill);color:#fff;
    border-color:var(--accent-solid)}

  /* Below lg the two panes stack to one column and the page scrolls, so the
     inner panes give their scroll back to the page rather than trapping the
     gesture. A drag handle over stacked panes resizes nothing — hidden. */
  @media (max-width:1023px){
    .redline-page .rl-grid{grid-template-columns:minmax(0,1fr)!important;height:auto}
    .redline-page .rl-doc,.redline-page .rl-side{grid-column:auto;min-height:280px}
    /* THE PHONE GETS NO DESKTOP OVERLAY. The queue stacks with the panes rather
       than being dropped: it is the reading order, and it is the pane that
       matters MOST on a small screen, so it keeps its place at the top of the
       stack. It does not need 280px of it — a queue is as tall as its rows.
       Every rule the overlay adds is unwound here, including the scrim and the
       edge door, which have nothing to open on a page where the queue is
       already in flow and always visible. */
    .redline-page .rl-queue{position:static!important;transform:none!important;
      visibility:visible!important;
      width:auto!important;grid-column:auto;min-height:0;max-height:46vh;
      border:1px solid var(--color-divider)!important;border-radius:var(--radius)!important;
      box-shadow:0 1px 2px rgba(15,23,42,.05)!important;z-index:auto!important}
    .redline-page .rl-q-scrim,.redline-page .rl-q-tab,
    .redline-page .rl-q-min{display:none!important}
    .redline-page .rl-resizer{display:none}
    /* ---- THE CLAUSE PANEL DOES NOT STACK, AND THAT IS THE OPPOSITE CALL FROM
       THE QUEUE'S, ON PURPOSE. The queue is the reading order and belongs at
       the top of a stacked page whatever the width. This panel is about ONE
       clause and is shut until a reader presses that clause's pill, so putting
       it in flow would print one arbitrary clause's history above the contract
       and leave the pill with nothing to open. It stays an overlay and moves
       from the PAGE's wall to the WINDOW's: below this width .rl-grid is
       height:auto and as tall as the whole stacked page, so an absolute panel
       pinned top-to-bottom inside it would run off the bottom of the screen.

       IT ALSO STOPS BEING THE CARDS COLUMN HERE, because there is no second
       track to be: the grid is one column and the divider is not drawn. So it
       takes a width of its own again, and only here — the rule it inherits
       above (be exactly the cards column) has nothing to point at. */
    .redline-page .rl-cp{position:fixed;top:0;bottom:0;right:0;left:auto;
      grid-column:auto;grid-row:auto;width:min(520px,92vw);z-index:56}
  }
  /* ---- THIS PAGE HAS NO DRAWER BUTTON, SO IT MUST NOT HAVE A DRAWER ----
     The engine's own narrow rule turns .nego-pane.index into an off-canvas
     drawer below 760 and reveals #nego-drawer to open it again. That button is
     markup belonging to the negotiation ROOM; this page never renders it. The
     rule reached here anyway, so on a phone the tracked-changes column was
     translated off the right of the screen with nothing anywhere to bring it
     back — the decisions were simply unreachable. Written at three classes so
     it outranks the engine's two on specificity rather than on sheet order,
     which is not in this file's favour (see the note above .rl-paper). The
     column stacks under the document instead, which is what the rule directly
     above already arranges for it. */
  @media (max-width:760px){
    .redline-page .nego-pane.index{position:static;width:auto;transform:none;
      box-shadow:none;z-index:auto}
    .redline-page #nego-drawer{display:none!important}
  }
  /* ---- ONE CARD, NOT THREE ----
     The queue is a card, because it is a list of rows and rows need a surface.
     The document column and the change column are NOT: the sheet is its own
     object with its own lift, and each change card is its own object too, so
     wrapping either in a second bordered box is the box-inside-a-box the
     header gave up years ago. Both sit straight on the page (Young, 10 Aug
     2026) — which is also what finally lets the warm paper read as paper,
     since a cream sheet on a white card is just a slightly grubby card. */
  .redline-page .rl-col{background:var(--color-surface);border:1px solid var(--color-divider);
    border-radius:var(--radius-lg);box-shadow:0 1px 2px rgba(15,23,42,.05);min-height:0;overflow:hidden;
    display:flex;flex-direction:column}
  ${''/* The clause panel wears .rl-col too, and this .rl-col rule sits LATER
     in the sheet than .rl-cp's own border-radius:var(--radius) at equal specificity — so
     order handed the panel the column's 14px corners. Written at three
     classes so the square corner wins on specificity, not on position
     (owner-asked 16 Aug 2026: square, both seats). */}
  .redline-page .rl-col.rl-cp{border-radius:var(--radius-lg)}
  ${''/* ---- THE CHANGE COLUMN IS ONE WHITE CARD AGAIN (owner-reported 22 Aug
         2026, off the mock-up's own rail: "tracked changes should be a large
         white card that looks like the image with change cards laid over the
         larger white card") ----
         This REVERSES two standing decisions, both of them the owner's own and
         both recorded rather than quietly dropped:
           · 10 Aug 2026 — the strip came off and "the pane stays transparent
             … the change column is not a card". The reasoning was three nested
             frames at 300px (band, card, card body) reading as heavy;
           · 22 Aug 2026 — the mock-up drew this card and it was DELIBERATELY
             not taken, on the same reasoning ("at the 300px the divider allows,
             a box round a column of boxes reads as clutter").
         The column rests at 460px now, not 300, which is the fact that moved
         under both of those arguments: the mock-up's rail is drawn at that
         width and it does not read as clutter there.

         IT IS .rl-col's OWN CARD, NOT A SECOND ONE. This rule used to switch
         .rl-col's card off for this column; it now only ADDS the rail's own
         padding, so the surface, the border and the corner all come from the
         one place the page already defines them and there is nothing to keep
         in step. overflow stays visible — the clause panel and the queue slide
         out of this column's box and clipping them would park them behind it.

         THE HEAD'S HAIRLINE SURVIVES AND STILL MEANS WHAT IT MEANT: it
         separates the caption row from the cards. What it no longer has to do
         is stand in for a box that was not there. */}
  .redline-page .rl-side{border-radius:var(--radius);overflow:visible;padding:var(--s-3) 0 0}
  ${''/* radius 0, not 14: the doc column clips (overflow:hidden), so a radius
     here rounds the sheet's own corners even with no border of its own —
     see the square-corners note on .rl-paper. */}
  .redline-page .rl-doc{background:none;border:0;border-radius:0;box-shadow:none;min-height:0;
    overflow:hidden;display:flex;flex-direction:column}
  .redline-page .rl-doc .nego-scroll{flex:1;min-height:0;overflow-y:auto;padding:var(--s-1) 2px 28px}
  /* The quiet end of the toolbar: separated by a hairline so the row reads as
     "what this does" then "how it is set", rather than as one undifferentiated
     line of nine controls. */
  .redline-page .rl-setwrap{display:inline-flex;align-items:center;gap:var(--s-2);flex:none;
    padding-left:10px;margin-left:2px;border-left:1px solid var(--color-divider)}
  @media (max-width:900px){
    .redline-page .rl-setwrap{border-left:0;padding-left:0}
  }
  .redline-page #rl-changes-col{border-radius:var(--radius)}
  .redline-page #rl-changes-col h3{font-size:var(--t-label);
    color:var(--color-neutral-500);font-weight:var(--w-title)}
  /* ---- THE COLUMN'S CONTROLS ARE THE CONTROLS ----
     These two used to be display:none here because the page header carried
     proxies for them — and when the proxies were removed (they crowded the
     strip until the contract dropdown clipped mid-word) the hiding rules
     stayed, so the send and the bulk verbs existed in the DOM and appeared
     NOWHERE. jsdom cannot see display:none, which is why every test stayed
     green while the screen went dark. The embed styling is now the base
     styling: one look, every mount. */
  /* ---- THE BULK PAIR'S RULES WENT WITH THE PAIR ----
     They dressed .nego-bulk on the counterparty's seat, the last place this
     page drew it. That block is gone from redlinePanesHtml (see the note
     there), so the rules would style nothing — and dead rules for a removed
     control are how a control comes back by accident. The classic negotiation
     tab still draws .nego-bulk and still has its own rules, above. */

  /* ==========================================================================
     THE MOCK-UP'S TREATMENT (owner-approved render, 22 Aug 2026)
     ==========================================================================
     Everything below restyles this page to the design the owner signed off. It
     is written as ONE BLOCK, at the end of the sheet, on purpose: the rules it
     supersedes are scattered through three thousand lines, and a reader asking
     "what did the redesign change?" can read it here instead of hunting. Every
     selector below is at LEAST as specific as the rule it beats, so it wins on
     order rather than on weight — no !important anywhere, which is the standing
     rule at .rl-rej: weight wins the fight and hides the next one.

     AND IT IS PROVED IN A BROWSER, NOT BY READING. Same rule, same reason:
     redline-verify reads the COMPUTED value of the sizes named here, because a
     declaration that loses a cascade fight looks perfectly correct in the file.

     WHAT IS DELIBERATELY NOT HERE, each because the owner ruled on it:
       · the change column is NOT boxed — the mock-up draws a white card round
         it and this page keeps the transparent column (see .rl-col's own note);
       · Jambo band stays, folded, above the cards;
       · the divider stays and only its resting place moves (see RL_RIGHT_W0).
     ------------------------------------------------------------------------ */

  /* ---- 1 · THE HEAD IS ONE WHITE BAND ----
     Full width, its own 24px inset, a hairline under it. The page carries no
     padding of its own any more (see renderRedline), so this band and the
     control bar below it run edge to edge while the working area keeps the
     product's page measure. */
  ${''/* ---- ONE LINE, AND IT MUST NOT WRAP (owner-reported 22 Aug 2026, off a
         screenshot: "you have placed the buttons on the left side of the
         screen") ----
         The acts were not placed on the left — the head WRAPPED. .room-head is
         flex-wrap:wrap for the contract page, which needs it (its breadcrumb
         and its fact row are full-width items that take a line each); on this
         page there is neither, so a long contract name simply pushed the four
         buttons onto a second line, where they start at the left margin like
         any wrapped flex item. MEASURED on the reported name — 84 characters —
         at 1500px.
         THE TITLE IS WHAT GIVES, not the row: it already carries the ellipsis
         (see .room-head h1), and min-width:0 on the items around it is what
         lets a flex child shrink below its content at all. */}
  ${''/* WRAP IS BACK, AND THE FAULT ABOVE DOES NOT COME WITH IT (24 Aug 2026).
         This page draws the fact row now, and .room-facts is flex-basis:100% —
         a full-width item CANNOT take its own line in a nowrap row, so with
         nowrap the six facts were crushed in beside the buttons and the
         contract's name was squeezed out of the head entirely. MEASURED before
         it was touched.
         WHAT ACTUALLY FIXED THE 22 Aug REPORT IS KEPT and is the two rules
         below: the title carries the ellipsis and min-width:0 is what lets a
         flex child shrink under its content. nowrap was belt AND braces; the
         braces are what hold. Re-measured on the same 84-character name at
         1500px — the acts stay on line one and the facts take line two, which
         is exactly what the contract room has always done with this markup.
         align-items:center would centre the fact row against the title row, so
         the head aligns to its top and each row centres its own contents. */}
  /* THE PADDING IS THE PAGE MEASURE LESS WHAT THE ROW'S OWN CENTRING ADDS.
     This head is ONE row: the title's 18px line box is centred against the
     28px controls beside it, which puts its glyphs (--ctl-h - 18) / 2 below
     the row's top. Taking that back here is what lands them on the same
     vertical as every other page's title — see "ONE HEADER TOP" in
     index.html. Derived from the tokens, so a change to the control height
     carries the head with it rather than leaving a typed number behind. */
  ${''/* ---- THE SAME SIZED CARD AS THE CONTRACT WORKSPACE'S (Young ruled
         12 Sep 2026) ----
         *"The should the same sized card."* The two heads carry the same rows
         now — crumb, title with its quiet line, acts, facts — so all that was
         left between them was this box's own padding: MEASURED at 135.8 here
         against 129.8 in the room.

         THE TOP IS THE ROOM'S OWN NOW, and that is the ONE HEADER TOP rule
         being kept rather than broken. The calculation that used to sit here
         subtracted half a control's overshoot because the FIRST PAINTED GLYPH
         on this card was the title, riding a 28px acts row. The first glyph is
         the crumb now — the same first row, in the same place, as the room's —
         so the compensation is wrong by exactly the amount it used to correct,
         and pages-read-alike-verify caught it: 10px against Home's 14px.
         Plain --page-pad-t, exactly as .room-band spends it.

         THE BOTTOM IS WHAT MAKES THE TWO CARDS ONE HEIGHT, and it is tuned by
         MEASUREMENT against the room's card, not derived: this box pads where
         the room's band does not. Pinned as a RELATION — the browser file
         measures the two heads against each other and fails if either moves. */}
  ${''/* THE TITLE DOES NOT MOVE (owner, 10 Oct 2026: going Document ⇄
         Negotiate "you should see no movement"). The room's title sits at the
         band's 16px plus the head's own 2px; this head was 24px, so the title
         and its quiet line jumped 6px sideways. The LEFT is the room's 18px;
         the right keeps the band measure the working area lines up with
         (nego-redesign 4). Pinned in negotiate-as-drawn-verify 3b (title and
         line, x and y, against the Document tab). */}
  .redline-page #ws-head{background:transparent;padding:var(--page-pad-t) var(--band-pad-x) 0 18px;margin:0;
    ${''/* THE ROW GAP IS THE ROOM'S OWN 6px. It was 0 while this head was one
           line and had no rows to space; with the crumb and the quiet line it
           has three, and zero here left the card 14px shorter than the room's
           — the last of the difference between them. */}
    ${''/* ---- NO LINE ACROSS THE CARD (Young ruled 21 Sep 2026: "first remove
           the line going across the card") ----
           A 1px inset rule ran the full width of the head, just under the fact
           row, and it said nothing the card does not already say: the head is
           a WHITE band and the page under it is grey, so the surfaces part
           themselves, and the control row twelve pixels below carries its own
           rule already. MEASURED, the contract room's own band draws no such
           line — so this rule was also the last thing making the two heads
           differ, which is the opposite of what the 12 Sep ruling asked for. */}
    flex:none;flex-wrap:wrap;gap:6px var(--s-3);
    align-items:center}
  .redline-page #ws-head .room-facts{flex-basis:100%}
  ${''/* ---- THE COMPANY, THE KIND AND THE ROUND, UNDER THE TITLE ----
         Its own line, so the title line carries the agreement and the buttons
         and nothing else. Full width, so it can never be drawn into the title
         row however short it is. */}
  ${''/* Its top margin is the room's own .room-sub margin (3px) — the pair sit
         in the same place inside .room-id now, and 1px here was the last two
         pixels between two cards the owner asked to be one size. flex-basis
         and order are inert where it stands (it is no longer a flex child of
         the head) and are kept so nothing depends on their absence. */}
  .redline-page #ws-head .room-headsub{flex-basis:100%;order:1;margin:3px 0 0;
    font-size:var(--t-meta);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;
    text-overflow:ellipsis}
  .redline-page #ws-head .room-facts{order:2}
  ${''/* ---- AND THE BUTTONS NEVER WRAP (owner-asked 24 Aug 2026) ----
         flex:none was already on .room-acts, which stops them SHRINKING; what
         let them fall to a second line was the title demanding its content
         width beside them. The title ellipsises into whatever is left (basis 0
         above, and these three properties are what actually cut the words), so
         line one always fits. The whole name is on the h1's own hover. */}
  .redline-page #ws-head .room-acts{flex:none;flex-wrap:nowrap}
  .redline-page #ws-head .room-name{min-width:0}
  .redline-page #ws-head h1{min-width:0;overflow:hidden}
  .redline-page #ws-head h1 .room-title-back{display:block;max-width:100%;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}
  ${''/* flex-basis 0, NOT auto — and that one word is what lets the head both
         wrap the fact row and keep the acts on line one. With basis auto the
         name block DEMANDS its content width, so an 84-character contract name
         made line one wider than the head and the acts wrapped underneath it,
         starting at the left margin: the exact fault of 22 Aug, back the moment
         wrap returned. With basis 0 it takes only what is left over and the h1
         ellipsises into it, so line one always fits and only the full-width
         fact row ever takes a line of its own. .room-acts is already flex:none,
         so it never gives up a pixel. MEASURED on that same name at 1500, 1440
         and 1280. */}
  .redline-page #ws-head .room-id{min-width:0;flex:1 1 0;overflow:hidden}
  .redline-page #ws-head .room-name{gap:10px;flex-wrap:nowrap;min-width:0}
  /* The reference is the way back — a button wearing the render's quiet grey.
     Its hover is the only sign it is one, which is what a crumb has always
     been. */
  .redline-page #ws-head .room-name-id{flex:none;border:0;background:none;font:inherit;
    font-size:var(--t-card);font-weight:var(--w-body);color:var(--color-neutral-600);padding:0;cursor:pointer;
    display:inline-flex;align-items:center;gap:6px;line-height:1.3}
  .redline-page #ws-head .room-name-id:hover{color:var(--accent-ink)}
  .redline-page #ws-head .room-name-id i{font-style:normal;color:var(--color-neutral-400)}
  ${''/* 20 Sep 2026 (the redesign order): the title takes the page rung on BOTH
         heads — the room's rule moved to --t-page and pages-read-alike 2 asks
         that the two agree, so this one follows it by the same token. */}
  .redline-page #ws-head .room-name h1{font-family:var(--font-title);font-size:var(--t-page);font-weight:var(--w-title-serif);letter-spacing:-.01em;min-width:0;
    line-height:var(--lh-tight);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  ${''/* The title line is a BUTTON on this card and plain text on the room's,
         and a button's own line box came out 2px shorter — the last two pixels
         between two cards the owner asked to be one size. It takes the h1's
         line-height, so the row matches by construction rather than by a nudge;
         the door itself is untouched. */}
  .redline-page #ws-head .room-name h1 .room-title-back{font-size:var(--t-page);font-weight:var(--w-title-serif);
    line-height:inherit}
  .redline-page #ws-head .room-stat{font-size:var(--t-body);font-weight:var(--w-title)}
  .redline-page #ws-head .room-round{font-size:var(--t-card);font-weight:var(--w-body);color:var(--color-neutral-600);
    background:none;border:0;padding:0;letter-spacing:0}
  /* Who leads this negotiation stays — it is the one place the page says it —
     as quiet text with a hairline before the acts, which is the render's own
     treatment. It is not a chip on this page. */
  ${''/* THE CHIP'S OWN RULE MOVED TO index.html, 22 Aug 2026 (owner-reported:
         "do not put a grey box around it similar to negotiations page"). This
         page had stripped the box in a scoped rule of its own while the
         contract room kept the pill, so one contract wore two chips depending
         on which of its pages you stood on. The flat treatment — no box, the
         hairline before the acts, quiet ink — is the BASE rule now, so both
         heads read it from one place and there is nothing to keep in step. */}
  .redline-page #ws-head .room-acts{gap:var(--btn-group-gap);align-items:center;flex:none}
  ${''/* ---- ONE FILLED ACT, AND IT IS PUBLISH ROUND ----
         The render draws four buttons of which exactly one is filled — the
         platform's own button rule, which this head was breaking: the review
         door wore .rl-pb-btn's fill and read as a second primary beside the act
         that closes the round. Bordered here, filled nowhere. Scoped to this
         head so the class keeps its own clothes wherever else it draws. */}
  ${''/* ---- FOUR BUTTONS, ONE HEIGHT (owner-reported 22 Aug 2026: "the height
         of the buttons for more, internal review, share, publish round should
         be the same height") ----
         MEASURED, this row drew THREE heights: More at 34 (its own class set
         one — fixed at .ws-more-btn), Share at 28 (.ui-btn-lg's), and Publish
         Round and Internal review at **32.1875** — a fraction, because
         .rl-btn and .rl-pb-btn name no height at all and theirs fell out of
         13px type plus 6px of padding plus a border. Two of the four were also
         a size smaller than the other two.

         THE CAUSE IS THE REDESIGN'S OWN DOING and worth stating: these two
         buttons belong to the CONTROL BAR, where .rl-btn's metrics feed
         rlFitTabRow's four-rung fold ladder and must not move. The 22 Aug
         redesign moved them up into the head, where the platform's .ui-btn-lg
         governs — so they arrived wearing the wrong row's measurements.

         SO IT IS PINNED HERE, IN THE HEAD, AND NOWHERE ELSE. rlFitTabRow
         measures '.rl-tabrow' and its '.rl-head'; this selector cannot reach
         either, so the ladder is untouched — and the same classes keep their
         own metrics wherever else they draw (a narrowed reviewer's bar, the
         counterparty's mount).
         EVERY button in the row, not the two reported: a rule naming the two
         that happened to be wrong today is one the next button added here
         walks straight past.
         DISPLAY IS PART OF THE FIX — .rl-pb-btn computes 'block', and a block
         at a fixed height does not centre its own words. Colour, border, fill
         and the filled act's 700 are each button's own and are left alone. */}
  .redline-page #ws-head .room-acts button{height:var(--ctl-h);padding:0 var(--pad-ctl-x);gap:var(--btn-gap);font-size:var(--t-body);
    line-height:1.2;display:inline-flex;align-items:center;box-sizing:border-box;
    ${''/* ONE OUTLINE FOR THE WHOLE ROW (owner-asked 23 Aug 2026: "the more
           buttons should have the same color outline like the other buttons").
           MEASURED before it was touched, this row drew THREE accent borders:
           .ui-btn's 45% mix on More and Share, .rl-pb-btn's own 50% mix on
           Internal review, and .rl-btn-go's opaque --accent-solid on Publish
           Round. Three near-identical teals is worse than one wrong one — it
           reads as a rendering fault rather than as a decision.
           IT IS SETTLED HERE RATHER THAN IN EACH CLASS because two of those
           classes also draw on the CONTROL BAR, whose metrics feed
           rlFitTabRow's fold ladder; this selector is (0,3,1) and beats all
           three, and it reaches neither .rl-tabrow nor .rl-head. Same scope,
           same reason, as the height pin it sits inside. */}
    border-color:var(--rl-btn-line)}
  ${''/* THE ROW'S LINE, AS A VALUE ANY OTHER BUTTON ON THIS PAGE CAN READ
         (owner-asked 24 Aug 2026: every button should carry the line Share and
         More carry). It was written inline here; declared on the page root it
         is one value with several readers, so the card verbs and this row can
         no longer drift the way this row's own three accent borders once did.
         Declared on .redline-page rather than :root because it is this page's
         decision, and the counterparty's mount carries that class too. */}

  ${''/* ---- AND THE THREE CHECK SYMBOLS KEEP THEIR SQUARE (15 Sep 2026) ----
         The rule above pins every button this row draws to one height and one
         padding, which is right for a button with a WORD in it and wrong for a
         glyph: 11px each side turned a 28px square into a 46px lozenge the
         moment the checks moved into this row. Named here, at this rule's own
         weight plus one, so the row keeps its single rung and the squares keep
         being square. Fixed by SCOPE, never !important. */}
  .redline-page #ws-head .room-acts button.room-check{padding:0;width:var(--ctl-h,28px);
    ${''/* AND THE GLYPH SITS IN THE MIDDLE OF IT (Young reported it 15 Sep
           2026: "the signs are not in the middle of the boxes they sit in").
           MEASURED before it was touched: 1px of space to the left of the mark
           and 9px to its right, in a 28px box round an 18px glyph. .room-check
           states display:grid + place-items:center in HaTi's own sheet, which
           centres on both axes; the row rule above it states display:inline-flex
           with align-items:center and NO justify-content, and it is written at
           three classes to that rule's one, so it won — the mark was centred
           down the box and packed against its left wall. The centring is
           restated here rather than removed there, because the row rule's
           inline-flex is what keeps every other button in this row on one
           baseline. Fixed by SCOPE, never !important. */}
    justify-content:center;align-items:center}
  ${''/* 20 Sep 2026 (the redesign order): the line is --btn-edge, the button's own
         token — the reference draws one neutral hairline on every secondary
         button, and pages-read-alike 7 asks that both heads settle on the SAME
         outline. The 45% accent mix it was is what --btn-edge itself was
         until that day, so this is the same relation, kept by reading the
         token instead of restating its old value. */}
  .redline-page{--rl-btn-line:var(--btn-edge)}
  ${''/* ---- THE CHANGE INDEX (owner-approved render, 24 Aug 2026) ---- */}
  ${''/* ONE LEFT EDGE DOWN THE WHOLE COLUMN. The index block insetted itself
         12px while the pile headings and the rows sit at 16, so the column's
         own name started four pixels left of everything under it — which is
         the same misalignment the rows have just been taken off, one row up.
         The reference draws all three on one vertical. */}
  .redline-page .rl-idx{padding:var(--s-3) var(--s-4) 11px;border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-idx-top{display:flex;align-items:flex-end;gap:var(--s-3);
    border-bottom:1px solid var(--color-divider);margin-bottom:9px}
  .redline-page .rl-idx-top .rl-idx-sp{flex:1;min-width:6px}
  ${''/* SEND ALL SITS IN THIS ROW WITHOUT BEING RESTYLED (owner-asked 26 Aug
         2026: "only move the button"). The row is align-items:flex-end and its
         own hairline runs under it, so a control with no lift would sit ON the
         line. This is placement, not dress: the button's fill, ink, size and
         disabled face are the ones it arrived with. */}
  .redline-page .rl-idx-top .rl-unsent-go,
  .redline-page .rl-idx-top .rl-close-go{margin-bottom:6px}
  ${''/* THE TITLE SITS ON ITS OWN UNDERLINE — the reference draws it as the
         column's one tab, a 2px accent rule under the words and nothing else,
         so the head reads as a heading rather than as a row of chips. The
         count in brackets is the quiet half of the name and takes the label
         ink; the title itself is the primary. */}
  ${''/* The 2px accent rule sits ON the head's own hairline rather than above
         it — pulled down by its own width — so the head reads as one ruled
         line with the title's tab on it, not as two rules at different
         heights. */}
  ${''/* ---- AND IT READS AT THE SEND BUTTON'S SIZE (owner-asked 25 Aug 2026,
         off a screenshot with the heading ringed: "the tracked changes font
         should be reduced to the same size Send All button font along with the
         number") ----
         MEASURED: the heading 19px against Send all's 13. The count rides
         INSIDE the name, so "along with the number" needs no second rule — it
         comes down with the words.
         NOTHING BELOW IT ENDS UP LARGER, which is what makes a heading this
         quiet hold: the card summaries under it came down to 13 in the same
         breath, so the column reads as one compact list rather than as a small
         title over big rows. THE 2px ACCENT RULE STAYS: with the size gone it
         is the whole of what marks this as the column's name, and the padding
         that lays it on the head's own hairline goes with it. */}
  .redline-page .rl-idx-title{flex:none;font-size:var(--t-meta);font-weight:var(--w-title);
    color:var(--color-text);letter-spacing:0;line-height:1.25;
    padding-bottom:var(--s-2);margin-bottom:-1px;border-bottom:2px solid var(--accent-solid)}
  .redline-page .rl-idx-title i{font-style:normal;font-weight:var(--w-strong);
    color:var(--color-neutral-600)}
  ${''/* ---- THE "N OPEN" MARKER IS RETIRED (owner-asked 27 Aug 2026) ----
         Its rules are deleted rather than left standing: a class nothing emits
         is a rule the next reader has to rule out. What it said — how many
         redlines still need somebody — is said by the piles below, each named
         for exactly the state it holds and each carrying its own count, which
         is a stronger statement of the same fact than one number over all of
         them. The class .rl-idx-open is STALE. */}
  .redline-page .rl-idx-bar{margin-top:9px;height:8px;background:var(--color-neutral-200);
    position:relative;overflow:hidden}
  .redline-page .rl-idx-bar i{position:absolute;left:0;top:0;bottom:0;display:block;
    background:var(--accent-solid)}
  .redline-page .rl-idx-foot{display:flex;align-items:center;gap:10px;margin-top:7px}
  .redline-page .rl-idx-sub{font-size:var(--t-meta);color:var(--color-neutral-600)}
  ${''/* The filter. Small, on the index's own line, and it keeps every option's
         count in its words so the split is readable without opening it. */}
  .redline-page .rl-idx-filter{font:inherit;font-size:var(--t-meta);height:24px;
    border:1px solid var(--rl-btn-line);background:var(--color-surface);color:var(--color-text);
    padding:0 var(--s-6) 0 var(--s-2);cursor:pointer;border-radius:var(--radius);appearance:none;-webkit-appearance:none;
    background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235F6D6B' stroke-width='2'><path d='M6 9l6 6 6-6'/></svg>");
    background-repeat:no-repeat;background-position:right 6px center}
  ${''/* .rl-idx-narrowed IS RETIRED (owner-asked 26 Aug 2026) and its rules
         go with it rather than being left to dress an element nothing draws.
         It was the amber band reading "Showing one side only" and it was the
         screen printing the reader's own choice back at them, twelve pixels
         under a labelled dropdown already saying it. See the note at its
         builder for what carries its safety property now. The dropdown above
         is untouched. */}

  ${''/* ---- AND THE LAST BOLD ONE FLATTENED TOO (owner-asked 23 Aug 2026:
         "publish round should not be bold") ----
         .rl-btn-go was excluded from this rule the day the fill came off, so
         the act would still LEAD the row by weight. The owner has now taken
         the weight as well, which is the fourth time this head has been asked
         to quieten down and the same answer each time: this reader reads
         emphasis as shouting. The row leads by POSITION and by the accent
         outline alone; nothing in it is bold.
         BOTH BUTTONS WEARING THE CLASS GO, exactly as when the fill came off —
         Publish Round and Close Round are both .rl-btn-go, and flattening one
         while leaving the other is the inconsistency the last report was about.
         SCOPED TO THE HEAD, which is what keeps it safe: .rl-btn and .rl-btn-go
         also draw on the CONTROL BAR, whose metrics feed rlFitTabRow's fold
         ladder, and this selector reaches neither .rl-tabrow nor .rl-head.
         ---- AND MEDIUM, NOT REGULAR (the Compact ladder, 26 Sep 2026) ----
         Nothing here is bold still: medium is the ONE label weight every
         button in the product carries, the filled act included. Regular was
         what made Share read lighter here than the same Share in the contract
         room (the button review's finding "one button, two weights"). */}
  .redline-page #ws-head .room-acts button:not(.ui-btn-primary){font-weight:var(--w-label)}

  .redline-page #ws-head .rl-pb-btn{background:none;
    border:1px solid var(--btn-edge);
    color:var(--accent-ink);font-weight:var(--w-label);box-shadow:none}
  .redline-page #ws-head .rl-pb-btn:hover:not(:disabled){
    background:color-mix(in srgb,var(--accent-solid) 8%,transparent)}

  /* ---- 2 · THE READING TABS ARE TABS ----
     Full height of the bar, an underline on the live one, and a count on
     Redlined. They were a grey pill group at 12px — the smallest control on a
     row whose job is naming what the paper below is showing.
     SCOPED TO .rl-readwrap, so the SEAT switch beside it (the same builder's
     classes) keeps its own box: two controls, two shapes, one row.

     ---- AND NOT SCOPED TO ONE PAGE (owner-asked 23 Aug 2026: "in the
     counterparty page, the redlined, agreed and with changes should be similar
     to what is in image 2 from the negotiations page") ----
     THE CLOTHES FOLLOW THE BUILDER, NOT ONE OF ITS HOMES. rlReadSegsHtml is
     the ONE builder and it has TWO homes: this page's control bar, and the
     counterparty's own .pw-id header. This block was written scoped to
     .redline-page .rl-readwrap, so their copy fell through to the base
     .rl-seg rule and drew the grey pill group these tabs replaced — MEASURED:
     13px in a bordered box with background rgb(241,245,249), the live one a
     white FILL, resting ink the label shade.

     THIS IS THE SAME TRAP, ONE LAYER ALONG. On 15 Aug the base .rl-segwrap /
     .rl-seg rules were scoped to .redline-page and their header rendered as
     one run of unstyled text; the fix then was to unscope them, and the note
     recorded it as "the clothes follow the builder". The 22 Aug redesign then
     added THIS dress and scoped it the same way, so the counterparty was left
     on the old one. Unscoped now, which is safe because .rl-readwrap wraps the
     reading switch and nothing else — the seat switch is .rl-segwrap and keeps
     its box, which is what the paragraph above is protecting.

     THE HEIGHT IS DELIBERATELY auto RATHER THAN A NUMBER, and that is what
     lets one dress fit both rows: on this page align-items:stretch takes the
     44px control bar's full height, and in their compact header it takes the
     header's. Pinning 44 here would push their header open.

     AND NO BACKTICKS IN THIS FILE'S COMMENTS: the stylesheet is returned from
     a JS template literal, so one ends the string and the file stops parsing.
     Caught by the linter the moment this note was written.

     THE WRAP IS .rl-segwrap.rl-readwrap, NOT A BARE .rl-readwrap, AND THAT IS
     THE WHOLE OF WHY THIS WORKS. Unscoping is not free: it DROPS specificity.
     The element carries both classes, and line 1266 declares the pill box
     twice — once bare and once as .redline-page .rl-segwrap. A bare
     .rl-readwrap scores the same as that first one and LESS than the second,
     so the first attempt at this fix dressed the counterparty correctly and
     handed the OWNER's tabs their grey box back. Measured, and caught by the
     browser file comparing the two pages against each other rather than
     against a typed colour. Matching on both classes scores the same as the
     scoped rule and sits later in the sheet, so it wins on both pages without
     reaching for !important — which would win this fight and hide the next. */

  .rl-segwrap.rl-readwrap{background:none;border:0;padding:0;height:auto;gap:2px;
    align-items:stretch}
  ${''/* 20 Sep 2026 (the redesign order): a resting tab is the secondary ink at
         label weight and the live one the page ink at strong weight over the
         accent rule — the reference's own .tabs button / .tabs button.on rules,
         and the same values the room's tabs and the settings tabs wear, so
         pages-read-alike 3 measures one control on every page. */}
  .rl-readwrap .rl-seg{height:auto;padding:0 14px;font-size:var(--t-body);font-weight:var(--w-label);
    color:var(--color-neutral-600);display:flex;align-items:center;gap:7px;box-shadow:none;background:none}
  .rl-readwrap .rl-seg:hover{color:var(--color-text)}
  .rl-readwrap .rl-seg.on{font-weight:var(--w-title);color:var(--color-text);
    background:none;box-shadow:inset 0 -2px var(--accent-solid)}
  .rl-readwrap .rl-seg-n{font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-body);
    font-variant-numeric:tabular-nums;color:var(--color-neutral-500)}
  .rl-readwrap .rl-seg.on .rl-seg-n{color:var(--color-text)}

  /* ---- 3 · THE RIGHT-HAND CONTROLS QUIETEN DOWN ----
     One box for the text size, a teal-filled seat switch, and a plain link back
     to the list. "N needs you" keeps its dot and loses its box: it is a way
     INTO the work, not an act, and a bordered amber chip beside four other
     bordered things was the loudest thing on a row of quiet ones. */
  ${''/* ---- AND THE HEAD STRETCHES, WHICH IS WHAT MAKES THE FIT LADDER
         HONEST ----
         It was align-self:center, which was harmless while the row had no
         height of its own. The bar is a fixed 44px now, so a centred head sits
         6px below the row's top merely by being SHORTER than the row — and the
         ladder's "has the head dropped to a second line?" test measures exactly
         that offset. Each rung made the head shorter, which pushed it further
         down, which read as still-dropped: the row folded three rungs on a
         window with 300px to spare. Stretched, the head's top IS the row's top
         until it genuinely wraps, which is the only thing the test should ever
         be answering. Its children keep centring themselves. */}

  /* ONE BOX, NOT THREE BUTTONS. The A⁻/A⁺ presses are kept — they are the
     control, they are what the suite drives, and the Document tab and the
     counterparty's page draw the same builder — but the group now reads as the
     single 28px bordered box the render draws, with the buttons as bare glyphs
     inside it rather than three raised chips. */
  /* ---- UNSCOPED 23 Aug 2026 — THE CLOTHES FOLLOW THE BUILDER ----
     The comment above already said it in its own words: the Document tab and
     the counterparty's page draw the same builder. The RULE then said
     .redline-page, so those two homes and the design step's preview went on
     drawing the pre-redesign three-chip grey pill — one builder, two looks,
     with the note claiming otherwise. Third time this exact trap has been paid
     for in this file.

     UNSCOPING IS SAFE HERE and it is worth saying why, because it is not
     always: .rl-type-step is a single class, the base rule sits 2,350 lines
     ABOVE this one, and equal specificity is settled by source order — so this
     block wins wherever it applies, with no !important, which would win the
     fight and hide the next one. The dark pair keeps its html.dark prefix,
     which is one class heavier than the base's own dark rule and later
     besides. */
  .rl-type-step{height:28px;padding:0;gap:0;background:var(--color-surface);
    border:1px solid var(--btn-edge);align-self:center}
  .rl-type-step button{width:26px;height:26px;background:none;border:0;
    color:var(--color-neutral-600);font-size:var(--t-label)}
  .rl-type-step button:hover{background:var(--color-neutral-100);border:0}
  .rl-type-step .rl-type-out{font-family:inherit;font-size:var(--t-meta);font-weight:var(--w-body);
    color:var(--color-text);min-width:38px}
  /* The seat switch: a bordered box whose live half FILLS. It is the one
     two-state control on this row where the reader has to know at a glance
     which chair they are in — the whole page draws differently — so it is the
     one that earns the fill. accent-700, not --accent-solid: white on accent-600
     is 3.74:1 and this text is 13px. The same measurement that fixed the change
     column's count markers. */
  ${''/* THE CLAUSE PANEL'S History | + notes IS NAMED HERE, not given a copy
         of these values (owner-asked 25 Aug 2026). It is the same kind of
         control — a two-state switch whose live half fills — and the two had
         already drifted apart once by being written twice. One rule, two
         homes; f236 pins the pair so it cannot happen again. */}
  ${''/* ════ IT WEARS THE CONTRACT VIEW SWITCH'S CLOTHES (Young ruled it
         19 Sep 2026) ════════════════════════════════════════════════════════
         "The internal / external button should resemble how the contract /
         plain english button design looks like including the outline."
         MEASURED, the two were already the same control in every way but two:
         same height, same corner, same filled live half, same
         only-the-lit-half-is-bold. What differed was the BOX's edge
         (--color-divider, a grey hairline, against .doc-read-seg's
         --accent-ink) and the RESTING word (--color-neutral-500 against that
         same accent ink). One read as a control; the other read as a label
         with a shadow behind it.
         --accent-ink is the one accent token with a night answer, which is why
         .doc-read-seg uses it and why copying the value would have been the
         wrong move — the token carries the dark theme with it.
         AND THE CLAUSE PANEL'S History | + notes MOVES WITH IT, deliberately:
         the two share this rule because they had already drifted apart once by
         being written twice (owner-asked 25 Aug 2026), and f236 pins the pair.
         Both were offered; the owner took "both move together". */}
  ${''/* ---- AND THE SHADING FILLS THE WHOLE SHADED HALF (Young ruled it
         19 Sep 2026) ----------------------------------------------------
         "Shading should fill the whole shaded button." MEASURED: the box was
         28px tall with a 26px segment inside it and no clip, so the lit half
         drew as a rounded pill floating in a square box with a hairline of
         page showing along its top, bottom and corners. TWO CAUSES, both
         inherited from the base .rl-segwrap it was widened out of: the
         segment states its own height rather than taking the box's, and the
         base .rl-seg carries a border radius for the grey pill-in-a-trough
         control this one stopped being.
         (No backticks in this file — see f236. CSS never needs one, and a
         balanced pair inside this template literal is EVALUATED.)
         THE ANSWER IS .doc-read-seg's OWN, not a second set of numbers — the
         switch it was told to resemble clips at the box and lets its buttons
         take the full height, which is why its fill has always reached the
         edge. Copying the mechanism rather than the measurement is what keeps
         the two from drifting the next time either is retuned. */}
  ${''/* ---- THE BOX AND THE SEAM ARE THE ONE LIGHT GREY EDGE (26 Sep 2026, the
         button work order's third item: "some buttons have dark outlines when
         the common approach is a light grey outline") ----
         The frame was the accent ink, the same dark outline the owner boxed on
         the Document tab's switch, and the two halves met with no seam at all
         where neither was lit. It reads --btn-edge now, with a seam between the
         halves in the same grey, exactly as .doc-read-seg does; the lit half
         still fills, which is what says which chair you are in. */}
  .redline-page .rl-actions .rl-segwrap,
  .redline-page .rl-cp-head .rl-segwrap{height:28px;padding:0;gap:0;background:var(--color-surface);
    border:1px solid var(--btn-edge);align-self:center;overflow:hidden}
  .redline-page .rl-actions .rl-segwrap .rl-seg + .rl-seg,
  .redline-page .rl-cp-head .rl-segwrap .rl-seg + .rl-seg{border-left:1px solid var(--btn-edge)}
  .redline-page .rl-actions .rl-segwrap .rl-seg,
  .redline-page .rl-cp-head .rl-segwrap .rl-seg{height:100%;padding:0 var(--s-3);font-size:var(--t-meta);
    box-shadow:none;background:none;color:var(--accent-ink);border-radius:0}
  .redline-page .rl-actions .rl-segwrap .rl-seg.on,
  .redline-page .rl-cp-head .rl-segwrap .rl-seg.on{background:var(--accent-fill);color:#fff;
    font-weight:var(--w-title);box-shadow:none}
  /* The way back is words, not a chip. It ends the row, so it needs no box to
     be found — and a bordered control there read as a fifth button rather than
     as the door it is. */

  .redline-page .rl-livelist-n{font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-body);
    color:var(--color-neutral-500);background:none;border:0;padding:0}
  ${''/* ---- AND THE ACCENT INK HAS TO SURVIVE THE NIGHT ----
         The dark theme does not redefine the accent RAMP, so accent-800 is a
         deep green — fine on white, about 2.4:1 on an almost-black bar, which
         is the exact fault this page already recorded against the change
         column's live count. Every place this block puts accent-800 on a dark
         ground takes accent-300 instead. Found by photographing the page in
         dark rather than by reading the rules. */}

  /* ---- 4 · ONE PAGE INSET, SHARED WITH THE BANDS ABOVE (owner-reported
     22 Aug 2026: "the tracked changes cards are leaving space on the right
     hand side so move the card to occupy the space") ----
     This was 48px either side — the render's own .h-content measure — while
     the head and the control bar above are full-width white bands inset 24.
     MEASURED, that 24px difference IS the reported strip: the change column's
     right edge sat 49px inside the head's at every width, so the cards stopped
     short of a page that carried on without them.
     IT IS 24 ON BOTH SIDES, not just the reported one. Fixing the right alone
     would leave a quieter version of the same fault on the left, and what the
     report is really about is the working area lining up with the bands above
     it — which only one shared inset can promise. The contract loses nothing:
     its sheet is capped at RL_SHEET_MAX and centres inside its own track, so
     the extra 24px becomes margin beside a centred page rather than a longer
     line of text.
     It still sits on the MOUNT rather than on the page, because the bands are
     full-width and one padding on #view-redline could not do both.
     THE WORKING AREA IS THE WINDOW and nothing scrolls past it: the contract
     and the change column fill it and each scrolls inside itself, which is the
     rule this page has always had. */
  .redline-page #redline-host{flex:1;min-height:0;display:flex;flex-direction:column;
    padding:var(--s-4) var(--s-6) 26px}
  @media (max-width:900px){
    .redline-page #redline-host{padding:var(--s-3) var(--s-4) 20px}
    .redline-page #ws-head,.redline-page .rl-tabrow{padding-left:var(--s-4);padding-right:var(--s-4)}
  }

  /* ---- 5 · THE CONTRACT FILLS ITS COLUMN AT A STEADY SIZE ----
     The sheet was a fixed 660px page MAGNIFIED to fit its column, so the words
     changed size as the divider moved. It is fluid now: the paper takes the
     column, the reader's own text-size choice is the only thing that changes
     the words, and the margins are the render's 56px. The zoom wrapper is
     pinned at 1 in the same breath; see rlApplyDocZoom, which no longer
     computes a fit, and RL_LEFT_MAX, which now measures the sheet's own
     readable ceiling rather than 660 × 2. */

  ${''/* The paper keeps its own warm hairline — that border belongs to the
         document, not to the page furniture. What it loses is the drop shadow:
         with the sheet filling its column there is nothing for a sheet to float
         above, and the render draws a flat page. */}

  ${''/* A MIN-WIDTH, and that is not a style choice. The sheet's narrow
         padding is set by an earlier phone-width block, and this sheet is
         written later — an unconditional 56px here would beat it and squeeze
         the phone. Writing the WIDE case behind min-width leaves that block the
         last word below 1024, where it belongs. It also keeps the phone's
         queue-unwind the LAST phone-width block in this file, which is how f931
         finds it. */}
  @media (min-width:1024px){

  }
  .redline-page .nego-pane.working{padding:0}
  /* The front matter and the body take the render's own sizes. --doc-scale
     still multiplies every one of them, so the reader's stepper reaches the
     paper exactly as it did. */
  .redline-page .rl-paper-title{font-size:calc(17px * var(--doc-scale,1));font-weight:var(--w-title)}
  .redline-page .rl-paper-sub{font-size:calc(13px * var(--doc-scale,1))}
  .redline-page .rl-clause h1,.redline-page .rl-clause h2,
  .redline-page .rl-clause h3,.redline-page .rl-clause h4,
  .redline-page .rl-clause h5,.redline-page .rl-clause h6{
    font-size:calc(14px * var(--doc-scale,1));font-weight:var(--w-title)}
  .redline-page .rl-doc .rl-paper p,.redline-page .rl-doc .rl-paper li{
    font-size:calc(14px * var(--doc-scale,1));line-height:1.75}

  /* ---- 6 · THE CHANGE COLUMN GROWS UP A SIZE ----
     The caption, the filters, the amber band and the cards all take the
     render's sizes. THE COLUMN ITSELF STAYS TRANSPARENT — the mock-up boxes it
     and the owner's own earlier decision does not, because at the 300px the
     divider allows a box round a column of boxes reads as clutter. */

  .redline-page .rl-card-verbs .rl-acc,.redline-page .rl-card-verbs .rl-send{font-weight:var(--w-label)}

  ${''/* A RECEIPT IS A SHAPE, NOT A TYPE SCALE. It shrank its id, its state and
         its clause a size below the working card's, which read fine on the
         owner's bench and broke the one rule this markup is built on: the same
         change must measure the same on both seats, and the two seats
         legitimately classify a change differently (their unsent draft is our
         sent ask). The receipt keeps the card's type and earns its height back
         from its padding and its missing verbs. */}



  ${''/* ============================================================
         THE CLAUSE LADDER (Young ruled 14 Sep 2026)
         ============================================================
         THE COLOURS ARE THE PAGE'S OWN AND NOT ONE NEW ONE. A move of ours
         wears the accent the marks already wear (--st-green-bg / --accent-ink,
         which is what .rl-us resolves to) and a move of theirs wears the amber
         .rl-them wears. That is the whole point: the chip on the clause and
         the marks inside it have to be the same two colours, or the key in the
         column head is a key to nothing.

         THE CHIP TAKES NO PIXEL OFF THE CONTRACT. It sits in .rl-clause-top,
         the row the heading and the formatting chip already share, and the
         pencil is pinned out of that row by its own rule — so the chip lands
         beside the heading and the row's height is the heading's, as before.
         It follows the sheet's own type (--doc-scale), like every other mark
         ON the paper. */}
  .redline-page .rl-rung{flex:none;font:inherit;font-size:calc(10.5px * var(--doc-scale,1));display:inline-block;
    font-weight:var(--w-title);
    padding:calc(3px * var(--doc-scale,1)) calc(7px * var(--doc-scale,1));
    border:0;border-radius:var(--radius);cursor:pointer;white-space:nowrap;
    background:var(--st-green-bg);color:var(--accent-ink);
    align-self:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;
    margin-right:calc(var(--rl-pill-reserve,78px) * var(--doc-scale,1))}
  ${''/* THE 62px IS THE PENCIL'S OWN RESERVE. It is pinned out of this row
         (position:absolute;right:0), so anything left in the flow runs
         straight under it — which is what the chip did, measured on a real
         page before this line existed. The heading reserves the same width
         with its own padding-right and the number is stated in both places
         deliberately: they are the same fact about the same pinned control,
         and a chip that reserved less would overlap it again. Where the
         pencil stands down for a colleague's lock the monogram takes the
         same box, so the reserve is right either way. */}
  
  ${''/* PINNED, LIKE EVERY OTHER FACE OF THIS CONTROL (15 Sep 2026): it sits
         in the reserve the heading already holds open, so turning typing on
         changes what the box WEARS and never where anything on the row sits.
         It keeps opacity:1 - a pencil that says Done may not be hover-only,
         because it is the way out of typing. */}
  .redline-page .rl-cp-pill.rl-cp-pill-done{position:absolute;right:0;top:0;opacity:1;flex:none;gap:4px;
    height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);border:1px solid var(--color-accent-600);
    background:var(--color-surface);color:var(--accent-ink);
    font-size:var(--t-meta);font-weight:var(--w-label);letter-spacing:0;text-transform:none}
  .redline-page .rl-cp-pill.rl-cp-pill-done svg{width:14px;height:14px}
  .redline-page .rl-cp-pill.rl-cp-pill-done:hover{background:var(--color-accent-100)}
  ${''/* THE SAVE SYMBOL (28 Sep 2026): a small light box, the symbol alone,
         shown once something has been typed (#clause-editor.ce-typed), its
         word on the hover. Same corner, same reserve, so the row never moves. */}
  .redline-page .rl-cp-pill.rl-cp-pill-save{width:26px;height:26px;padding:0;gap:0;border-color:var(--btn-edge);
    color:var(--accent-ink);background:var(--color-surface)}
  .redline-page .rl-cp-pill.rl-cp-pill-save svg{width:15px;height:15px}
  .redline-page .rl-cp-pill.rl-cp-pill-save:hover,
  .redline-page .rl-cp-pill.rl-cp-pill-save:focus-visible{border-color:var(--color-accent-600);background:var(--color-accent-50)}
  .redline-page .rl-cp-pill.rl-cp-pill-save[data-tip]:hover::after,
  .redline-page .rl-cp-pill.rl-cp-pill-save[data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;right:0;top:calc(100% + 6px);
    font-family:var(--font-body);font-size:var(--t-label);font-weight:var(--w-label);color:var(--color-neutral-600);white-space:nowrap;
    background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);padding:3px 6px;pointer-events:none}
  #clause-editor:not(.ce-typed) .redline-page .rl-cp-pill.rl-cp-pill-save{visibility:hidden}
  
  ${''/* ONE LINE, TWO PAPERS (the one-page Home plan, stage 3): Home's Redlined
         paper draws the same line under a stacked clause, so it wears the
         same clothes — :is() keeps each rule one rule, scoped. */}
  :is(.redline-page, .ig-redpaper) .rl-baseline{display:flex;flex-wrap:wrap;gap:4px 18px;margin:8px 0 16px;
    font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.5}
  :is(.redline-page, .ig-redpaper) .rl-baseline b{color:var(--color-text);font-weight:var(--w-title)}
  :is(.redline-page, .ig-redpaper) .rl-baseline button{border:0;background:none;padding:0;font:inherit;cursor:pointer;
    color:var(--accent-ink);text-decoration:underline;text-underline-offset:2px}
  .ig-redpaper.is-clean .rl-baseline{display:none}
  .redline-page .rl-rung-static{cursor:default}
  .redline-page .rl-rung:hover{filter:brightness(.96)}
  .redline-page .rl-rung:focus-visible{outline:2px solid var(--color-accent-600);outline-offset:1px}
  .redline-page .rl-rung-them{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .redline-page .rl-rung-settled{background:var(--st-green-bg);color:var(--st-green-fg)}
  .redline-page .rl-rung-grey{background:var(--color-neutral-100);color:var(--color-neutral-600)}
  ${''/* ---- YOU ARE NOT LOOKING AT TODAY'S WORDING, AND IT IS SAID IN RED
         (Young ruled 18 Sep 2026: "The Read as it stood, when it becomes Back
         to now, it should then turn red until I click back to read as it
         stood") ----
         Reading an earlier move is a TEMPORARY posture, and the one thing the
         reader must never do is take the clause under their eyes for the
         contract. Everything that says "you are in that posture" is ruby and
         nothing else on this page is: the chip on the clause itself, the way
         back beside it, the way back in the ladder row, and the outline on the
         row being read. They are one state, so they wear one colour — the
         chip and its button sit twelve pixels apart and two colours there
         would read as two different facts.
         AT EQUAL WEIGHT AND LATER IN SOURCE than .rl-rung's own steel, which
         is how it wins; never !important. */}
  ${''/* READING BACK IS A STATE THE READER MUST NOT LOSE TRACK OF, so the chip
         that says so is the loudest thing on the clause and is the way out of
         it.

         ---- AND SINCE 18 SEP 2026 THAT LOUD THING IS RED (Young ruled it:
         "The Read as it stood, when it becomes Back to now, it should then
         turn red until I click back to read as it stood") ----
         It was the accent, on the reasoning that a reading of the past is not
         one of the two SIDES and must not borrow either one's colour. That
         reasoning is kept here because it is the half that was wrong: the
         accent is also the colour of every live door on this page, so the one
         chip saying "these are not today's words" looked like every other
         thing a reader may safely press. Red is not a third side — it is this
         page's word for stop, which is what a temporary reading of an earlier
         move needs to say. It reads beside a refused rung's own ruby without
         confusion, because both mean the same thing: NOT THE LIVE WORDING.

         ONE STATE, ONE COLOUR, FOUR MARKS. The chip on the clause, the way
         back beside it, the way back in the ladder row, and the outline round
         the clause being read — they sit within a screen of each other, and
         two colours across them would read as two different facts. */}
  .redline-page .rl-rung-reading{background:var(--st-ruby-bg);color:var(--st-ruby-fg);
    box-shadow:inset 0 0 0 1px var(--st-ruby-dot)}
  .redline-page .rl-baseline button[data-rl-read-now],
  .redline-page .rl-rung-acts button[data-rl-read-now]{color:var(--st-ruby-fg)}
  ${''/* The clause being read back is dashed, not tinted: a fill would fight
         the marks inside it, which are the thing being read. */}
  .redline-page .rl-read-at{outline:1px dashed var(--st-ruby-dot);outline-offset:6px}

  ${''/* ---- THE LADDER IN THE CLAUSE PANEL ----
         The panel's own section furniture (.rl-cp-sec, .rl-cp-h) carries the
         heading; this is the list under it. A rail down the left with a dot
         per move, which is the shape every timeline in this product already
         uses — the History tab's, the desk's — so a reader meets one idea
         rather than three. */}
  ${''/* ---- THE LADDER IS A LIST THAT CARRIES ITS OWN NUMBERS ----
         Written plainly as .redline-page .rl-ladder this LOSES: the clause
         panel restores real list markers to every ol inside it
         (.hb-cv-deal .rl-cp-src ol,.redline-page .rl-cp-src ol, above), and a TYPE selector makes that
         rule (0,2,1) against this one's (0,2,0). Measured on a real page, the
         ladder drew "1. 2. 3." beside its own "R3 R2 R1" — two numbering
         systems on one list. Fixed by SCOPE, never !important, which is this
         codebase's own rule for a cascade fight. */}
  .hb-cv-deal .rl-cp-src ol.rl-ladder,.redline-page .rl-cp-src ol.rl-ladder,
  .redline-page ol.rl-ladder{list-style:none;margin:var(--s-2) 0 0;padding:0;position:relative}
  .redline-page .rl-rung-row{position:relative;padding:9px 0 9px 22px;
    border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-rung-row:last-child{border-bottom:0}
  .redline-page .rl-rung-row::before{content:'';position:absolute;left:4px;top:14px;
    width:9px;height:9px;border-radius:50%;background:var(--color-neutral-400)}
  .redline-page .rl-rung-row::after{content:'';position:absolute;left:8px;top:25px;bottom:-9px;
    width:1px;background:var(--color-divider)}
  .redline-page .rl-rung-row:last-child::after{display:none}
  .redline-page .rl-rung-row.rl-rung-you::before{background:var(--color-accent-600)}
  .redline-page .rl-rung-row.rl-rung-them::before{background:var(--st-amber-dot)}
  .redline-page .rl-rung-row.rl-rung-ok::before{background:var(--st-green-dot)}
  .redline-page .rl-rung-row.rl-rung-no::before{background:var(--st-ruby-dot)}
  .redline-page .rl-rung-row.is-reading{outline:1px dashed var(--st-ruby-dot);outline-offset:-1px}
  .redline-page .rl-rung-who{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;
    font-size:var(--t-meta);color:var(--color-neutral-600)}
  .redline-page .rl-rung-n{font-family:var(--font-code);font-weight:var(--w-title);color:var(--color-text)}
  .redline-page .rl-rung-when{margin-left:auto;font-size:var(--t-label);white-space:nowrap}
  .redline-page .rl-rung-tag{font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.05em;
    padding:2px 5px;border-radius:var(--radius);
    background:var(--color-neutral-100);color:var(--color-neutral-600)}
  .redline-page .rl-rung-no .rl-rung-tag{background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  .redline-page .rl-rung-ok .rl-rung-tag{background:var(--st-green-bg);color:var(--st-green-fg)}
  .redline-page .rl-rung-what{font-size:var(--t-meta);color:var(--color-text);margin-top:2px}
  .redline-page .rl-rung-on{font-size:var(--t-label);color:var(--color-neutral-500);margin-top:2px}
  .redline-page .rl-rung-say{font-size:var(--t-meta);color:var(--color-neutral-600);
    margin-top:2px;font-style:italic}
  .redline-page .rl-rung-say::before{content:'\\201C'}
  .redline-page .rl-rung-say::after{content:'\\201D'}
  .redline-page .rl-rung-acts{display:flex;gap:12px;flex-wrap:wrap;margin-top:5px}
  .redline-page .rl-rung-acts button{border:0;background:none;padding:0;cursor:pointer;
    font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);color:var(--accent-ink);min-height:var(--tap-min)}
  .redline-page .rl-rung-acts button:hover{color:var(--color-text)}
  .redline-page .rl-rung-acts button.acc{color:var(--st-green-fg)}
  .redline-page .rl-ladder-foot{margin-top:10px}
  .redline-page .rl-rung-base .rl-rung-what{color:var(--color-neutral-600)}

  ${''/* ---- THE RUNG'S WHOLE CLAUSE, OVER THE GREY (Young ruled 17 Sep 2026;
         THE CARD IS DORMANT since 18 Sep — "Remove the hovering feature in the
         ladder card for now" — so every .rl-peek rule below has no element to
         dress until the listeners are armed again in negotiation.js. The row's
         own cursor and wash STAY: the press is still a door onto the clause.)
         ----
         right:100% inside #rl-cp puts its right edge on the seam between the
         cards column and the paper's track, and it grows LEFTWARD into the
         surplus this page deliberately leaves grey. So it never covers the
         wording the reader is comparing it against, and the contract does not
         move by a pixel — it is a layer, not a column.

         IT IS THE PAPER'S OWN SHEET: the warm ground, the square corner the
         contract keeps, the document's face. A translation of a contract set
         in the product's UI face reads as a note ABOUT the contract; this is
         the contract.

         THE ROW SAYS IT CAN BE POINTED AT AND PRESSED. A quiet wash under the
         pointer, so the row a reader is about to open does not look like the
         row they have already chosen (is-reading, which is a dashed ruby
         outline) — and an ordinary pointer, because since 18 Sep 2026 the
         press GOES TO THE CLAUSE rather than pinning the card. zoom-in was
         right while the press only magnified what the hover already showed;
         it is a lie about a door. */}
  .redline-page .rl-rung-row[data-rl-rung-peek]{cursor:pointer}
  .redline-page .rl-rung-row[data-rl-rung-peek]:hover,
  .redline-page .rl-rung-row[data-rl-rung-peek]:focus-visible{
    background:color-mix(in srgb,var(--accent-solid) 5%,transparent)}
  ${''/* ---- outline:none BELONGS TO THE FOCUS RING, NOT TO THE HOVER ----
         It was written on the pair, to cancel the browser's own ring under
         the inset mark below. MEASURED 18 Sep 2026: a hover has no ring to
         cancel, and at (0,3,0) that declaration was deleting the ruby outline
         on the row being READ the moment the pointer touched it — which is
         precisely when the reader is looking at it. Fixed by SCOPE. */}
  .redline-page .rl-rung-row[data-rl-rung-peek]:focus-visible{
    outline:none;box-shadow:inset 2px 0 0 var(--color-accent-600)}
  .redline-page .rl-peek{position:absolute;right:100%;top:var(--s-3);z-index:4;
    width:min(420px,46vw);margin-right:10px;
    background:var(--color-doc-warm,#FDFCF6);
    border:1px solid var(--color-doc-warm-line,#EFE2C2);
    border-radius:0;box-shadow:var(--shadow-lg);
    padding:11px 14px 10px;--doc-scale:1}
  .redline-page .rl-peek-h{display:flex;align-items:baseline;gap:8px;
    padding-bottom:6px;border-bottom:1px solid var(--color-doc-warm-line,#EFE2C2);
    font-size:var(--t-label);color:var(--color-neutral-600)}
  .redline-page .rl-peek-who{font-family:var(--font-code);font-weight:var(--w-title);
    color:var(--color-text)}
  .redline-page .rl-peek-esc{margin-left:auto;font-weight:var(--w-title);white-space:nowrap}
  ${''/* THE WORDING SCROLLS INSIDE THE CARD rather than growing past the
         window: a forty-clause rung would otherwise draw a sheet taller than
         the screen with no way to reach its foot. */}
  .redline-page .rl-peek-body{margin-top:7px;max-height:44vh;overflow:auto;
    overscroll-behavior:contain;font-size:var(--t-meta);line-height:1.7;
    color:var(--color-doc-text,#1a1a1a)}
  .redline-page .rl-peek-acts{margin-top:8px;padding-top:7px;
    border-top:1px solid var(--color-doc-warm-line,#EFE2C2)}
  ${''/* Below the divider's own minimum there is no grey to grow into, so the
         card sits over the cards column instead of off the side of the page. */}
  @media (max-width:1023px){
    .redline-page .rl-peek{right:auto;left:var(--s-3);width:auto;margin-right:0}
  }

  ${''/* THE FIGURE, AS A TRACK. Where the argument is a number the whole
         argument fits on one line, and that line is the fastest reading on the
         page for a procurement reader who never opens the wording. */}
  .redline-page .rl-ladder-track{display:flex;flex-wrap:wrap;align-items:center;gap:5px;
    margin:0 0 var(--s-2);font-family:var(--font-code);font-size:var(--t-label);
    color:var(--color-neutral-600)}
  .redline-page .rl-ladder-track i{font-style:normal;color:var(--color-neutral-400)}
  .redline-page .rl-tr-n{padding:1px 5px;border-radius:var(--radius);color:var(--color-text);
    background:var(--color-neutral-100)}
  .redline-page .rl-tr-you{background:var(--st-green-bg);color:var(--accent-ink)}
  .redline-page .rl-tr-them{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .redline-page .rl-tr-ok{background:var(--st-green-bg);color:var(--st-green-fg)}
  .redline-page .rl-tr-no{background:var(--st-ruby-bg);color:var(--st-ruby-fg);text-decoration:line-through}
  .redline-page .rl-tr-u{font-family:var(--font-body)}

  ${''/* ---- THE KEY IN THE COLUMN HEAD ----
         Three short lines, label size, in the column whose cards they are
         about. It is not a band: no fill, no edge, no amber at rest — it is
         the head's own key, drawn where a key belongs. */}
  .redline-page .rl-legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin:var(--s-2) 0 0;
    font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.5}
  .redline-page .rl-legend span{display:inline-flex;align-items:center;gap:5px}
  .redline-page .rl-lg,.pw-id .rl-lg{width:10px;height:10px;border-radius:var(--radius);flex:none}
  .redline-page .rl-lg-us,.pw-id .rl-lg-us{background:var(--st-green-bg);box-shadow:inset 0 0 0 1px var(--color-accent-600)}
  .redline-page .rl-lg-them,.pw-id .rl-lg-them{background:var(--st-amber-bg);box-shadow:inset 0 0 0 1px var(--st-amber-fg)}
  .redline-page .rl-lg-base{background:transparent;box-shadow:inset 0 0 0 1px var(--color-divider),
    inset 0 -2px 0 var(--color-neutral-500)}

  ${''/* The board's own door on the control row wears the reading tabs' clothes
         so the four read as one row, and is NOT a fourth reading — it never
         takes the .on face, because the board is a window and not a mode the
         paper is in. */}
  ${''/* AND ITS SIZE IS THE TABS' TOO (the Compact ladder, 26 Sep 2026): it
         took the base segment's 12px and 26px from .rl-seg while the tabs
         beside it read 13px at the label weight. One text size and one weight
         in one row, on the everyday rung; the lit face keeps the bold. */}
  .redline-page .rl-boardseg{align-self:center;color:var(--accent-ink);font-size:var(--t-body);
    font-weight:var(--w-label);height:var(--ctl-h)}
  .redline-page .rl-boardseg:hover{background:var(--color-surface)}


  ${''/* ============================================================
         THE DEAL BOARD (Young ruled 14 Sep 2026)
         ============================================================
         A MODAL, NOT A PAGE, and it is dressed here rather than in the
         stylesheet the negotiate page injects, because it is drawn into
         #modal-root — which is OUTSIDE .redline-page, so every rule in
         redlineLayoutCss's scoped block would miss it. That is the
         clothes-follow-the-builder lesson, and it is why these selectors
         carry no .redline-page. */}
  /* ---- THE LADDER'S WINDOW, THE PLAYBOOK, THE FIGURE, THE NOTES (the
     artifact's panel, 14 Sep 2026) ---- */
  .redline-page .rl-rung-row.rl-rung-win{background:linear-gradient(90deg,color-mix(in srgb, var(--accent-solid) 9%, transparent),transparent 70%);
    margin-inline:-8px;padding-inline:30px 8px}
  .redline-page .rl-rung-row.rl-rung-win::before{left:12px}
  .redline-page .rl-rung-row.rl-rung-win::after{left:16px}
  .redline-page .rl-rung-acts button.rej{color:var(--st-ruby-fg)}
  .redline-page .rl-rung-acts button.grey{color:var(--color-neutral-600)}
  .redline-page .rl-pbook{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:var(--t-meta);
    color:var(--color-neutral-600);align-items:baseline}
  .redline-page .rl-pbook b{color:var(--color-text);font-weight:var(--w-title)}
  .redline-page .rl-pbook .rl-pb-prec{color:var(--color-neutral-600)}
  .redline-page .rl-pb-none{color:var(--color-neutral-400)}
  .hb-cv-deal .rl-scale,.redline-page .rl-scale{margin:6px 0 0;padding:16px 0 0}
  .hb-cv-deal .rl-sc-line,.redline-page .rl-sc-line{position:relative;height:42px;border-bottom:1px solid var(--color-divider);margin:0 10px}
  .hb-cv-deal .rl-sc-tick,.redline-page .rl-sc-tick{position:absolute;bottom:-1px;transform:translateX(-50%);font-size:var(--t-micro);
    color:var(--color-quiet);padding-top:26px;font-family:var(--font-code)}
  .hb-cv-deal .rl-sc-tick::before,.redline-page .rl-sc-tick::before{content:'';position:absolute;left:50%;top:18px;width:1px;height:8px;background:var(--color-divider)}
  .hb-cv-deal .rl-sc-mark,.redline-page .rl-sc-mark{position:absolute;transform:translateX(-50%);top:0;font-size:var(--t-micro);font-weight:var(--w-title);
    line-height:1;padding:3px 6px;border-radius:var(--radius);white-space:nowrap}
  .hb-cv-deal .rl-sc-mark::after,.redline-page .rl-sc-mark::after{content:'';position:absolute;left:50%;bottom:-8px;width:8px;height:8px;border-radius:50%;transform:translateX(-50%)}
  .hb-cv-deal .rl-sc-them,.redline-page .rl-sc-them{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .hb-cv-deal .rl-sc-them::after,.redline-page .rl-sc-them::after{background:var(--st-amber-dot)}
  .hb-cv-deal .rl-sc-you,.redline-page .rl-sc-you{background:var(--st-green-bg);color:var(--accent-ink)}
  .hb-cv-deal .rl-sc-you::after,.redline-page .rl-sc-you::after{background:var(--color-accent-600)}
  .hb-cv-deal .rl-sc-grey,.redline-page .rl-sc-grey{background:var(--color-neutral-100);color:var(--color-neutral-600)}
  .hb-cv-deal .rl-sc-grey::after,.redline-page .rl-sc-grey::after{background:var(--color-neutral-400)}
  .hb-cv-deal .rl-sc-below,.redline-page .rl-sc-below{top:auto;bottom:-34px}
  .hb-cv-deal .rl-sc-below::after,.redline-page .rl-sc-below::after{bottom:auto;top:-8px}
  .hb-cv-deal .rl-sc-zone,.redline-page .rl-sc-zone{position:absolute;top:28px;height:4px;background:var(--st-green-bg)}
  .hb-cv-deal .rl-sc-note,.redline-page .rl-sc-note{font-size:var(--t-label);color:var(--color-neutral-600);margin:40px 0 0}
  .redline-page .rl-figrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:var(--t-meta);margin-top:12px}
  .redline-page .rl-figrow input[type=number]{font:inherit;font-family:var(--font-code);width:72px;height:var(--ctl-h);
    border:1px solid var(--field-line,var(--color-divider));padding:0 8px;border-radius:var(--radius);background:var(--color-surface);color:var(--color-text)}
  .redline-page .rl-figrow input[type=range]{width:100%;accent-color:var(--color-accent-600)}
  .redline-page .rl-fig-u{color:var(--color-neutral-600)}
  .redline-page .rl-notes-row{display:flex;gap:10px;align-items:center;font-size:var(--t-meta);color:var(--color-neutral-600)}
  /* ---- THE DEAL BOARD PAGE (14 Sep 2026) ---- the grid steps aside for it */
  .redline-page.rl-board-on #rl-grid,.redline-page.rl-board-on .rl-turnwrap{display:none}
  .redline-page .rl-boardpage{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden;padding:16px 24px 0}
  .redline-page .rl-boardseg.on{background:var(--accent-fill);color:#fff;font-weight:var(--w-title)}
  ${''/* ---- THE DEAL BOARD AS AN INSPECTOR (Young picked it, 3 Oct 2026) ----
         A list of every point argued on the left, the whole of one point on
         the right; each scrolls in its own column so the head line stays put.
         Nothing is clipped: names wrap, wording is drawn whole. Below 1000px
         the two stack and the page scrolls as one. */}
  .db{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;font-size:var(--t-body)}
  .db-sum{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px;font-size:var(--t-meta);color:var(--color-neutral-600)}
  .db-sum b{color:var(--color-text);font-size:var(--t-card);font-weight:var(--w-strong);margin-right:8px}
  .db-sum .sp{flex:1}
  .db-f{height:var(--ctl-h);padding:0 12px;border:1px solid var(--btn-edge,var(--color-divider));border-radius:999px;
    background:var(--color-surface);color:var(--color-text);font:inherit;font-size:var(--t-meta);font-weight:500;
    white-space:nowrap;display:inline-flex;align-items:center;cursor:pointer;font-variant-numeric:tabular-nums}
  .db-f:hover{background:var(--nav-well)}
  .db-f.on{border-color:var(--color-accent-600);background:var(--color-accent-100);color:var(--accent-ink)}
  .db-f.is-zero{cursor:default;color:var(--color-neutral-500);border-color:var(--color-divider);background:transparent}
  .db-insp{display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:16px;flex:1 1 auto;min-height:0}
  .db-list{min-height:0;max-height:100%;overflow:auto;align-self:start;background:var(--color-surface);
    border:1px solid var(--color-divider);border-radius:var(--radius-lg)}
  .db-pane{min-height:0;overflow:auto;padding:0 2px 32px}
  .db-lg{position:sticky;top:0;z-index:1;display:flex;gap:6px;padding:8px 14px 6px;font-size:var(--t-label);
    font-weight:var(--w-title);color:var(--color-neutral-500);
    background:var(--color-neutral-100);border-bottom:1px solid var(--color-divider)}
  .db-lg-n{font-variant-numeric:tabular-nums}
  .db-irow{display:flex;flex-direction:column;gap:6px;width:100%;text-align:left;font:inherit;color:var(--color-text);
    background:var(--color-surface);border:0;border-bottom:1px solid var(--color-divider);border-left:3px solid transparent;
    padding:10px 14px 10px 11px;cursor:pointer}
  .db-irow:last-child{border-bottom:0}
  .db-irow:hover{background:var(--nav-well)}
  .db-irow.is-on{background:var(--color-accent-50);border-left-color:var(--color-accent-600)}
  .db-irow:focus-visible{outline:2px solid var(--color-accent-600);outline-offset:-2px}
  .db-ir-top{display:flex;gap:8px;align-items:baseline;justify-content:space-between}
  .db-ir-nm{font-weight:var(--w-title);font-size:var(--t-meta);min-width:0;overflow-wrap:anywhere}
  .db-ir-top .db-move{font-size:var(--t-label);flex:none}
  .db-vd{display:inline-flex;gap:6px;align-items:baseline;font-size:var(--t-label);font-weight:500}
  .db-vd i{flex:none;width:8px;height:8px;border-radius:2px;background:currentColor;box-sizing:border-box}
  .db-vd-std,.db-vd-in,.db-vd-agreed{color:var(--st-green-fg)}
  .db-vd-std i{background:transparent;border:2px solid currentColor}
  .db-vd-out{color:var(--st-ruby-fg)}
  .db-vd-words{color:var(--st-steel-fg)}
  .db-vd-ours,.db-vd-none,.db-vd-back{color:var(--color-neutral-600)}
  .db-card{background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg)}
  .db-card-h{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--color-divider)}
  .db-card-h .sp{flex:1}
  .db-card-nm{margin:0;font-family:var(--font-heading);font-size:var(--t-card);font-weight:var(--w-strong)}
  .db-card-when{font-size:var(--t-label);color:var(--color-neutral-600)}
  .db-card-scale{padding:0 18px 12px;border-bottom:1px solid var(--color-divider)}
  .db-gapline{margin:26px 0 0;font-size:var(--t-label);color:var(--color-neutral-600)}
  .db-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--color-divider)}
  .db-two>section{padding:14px 18px;min-width:0}
  .db-two>section+section{border-left:1px solid var(--color-divider)}
  .db-h4{margin:0 0 6px;font-size:var(--t-label);font-weight:var(--w-title);color:var(--color-neutral-500)}
  .db-who{margin:0 0 6px;font-size:var(--t-label);color:var(--color-neutral-600)}
  .hb-cv-deal .db-words,.redline-page .db-words{font-family:var(--font-doc);font-size:var(--t-body);line-height:1.6;color:var(--color-text)}
  .hb-cv-deal .db-words p,.redline-page .db-words p{margin:0 0 8px}
  .hb-cv-deal .db-words>*:last-child,.redline-page .db-words>*:last-child{margin-bottom:0}
  .db-why{margin:10px 0 0;font-size:var(--t-meta);color:var(--color-neutral-600)}
  .db-why b{color:var(--color-text);font-weight:500}
  .db-none-say{margin:0;font-size:var(--t-meta);color:var(--color-neutral-600)}
  .db-pb{padding:14px 18px;border-bottom:1px solid var(--color-divider)}
  .db-pb-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 20px;margin:0}
  .db-pb-grid dt{font-size:var(--t-label);color:var(--color-neutral-500);margin:0 0 3px}
  .db-pb-grid dd{margin:0;font-size:var(--t-meta)}
  .db-pb-grid dd b{font-weight:var(--w-title)}
  .hb-cv-deal .db-pb-grid .db-words,.redline-page .db-pb-grid .db-words{font-size:var(--t-meta);margin-top:4px}
  .db-pb-note{display:block;color:var(--color-neutral-600);font-size:var(--t-label);margin-top:2px}
  .db-moves-sec{padding:14px 18px}
  .db-moves-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .db-mv{display:grid;grid-template-columns:40px minmax(0,1fr);gap:10px;align-items:baseline}
  .db-mv-n{font-family:var(--font-code);font-size:var(--t-label);font-weight:var(--w-title);padding:1px 6px;border-radius:var(--radius);text-align:center}
  .db-mv-you .db-mv-n{background:var(--st-green-bg);color:var(--accent-ink)}
  .db-mv-them .db-mv-n{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .db-mv-b{display:flex;flex-direction:column;gap:1px;min-width:0}
  .db-mv-who{font-size:var(--t-label);color:var(--color-neutral-600)}
  .db-mv-tag{font-weight:var(--w-title);color:var(--color-text)}
  .db-mv-what{font-size:var(--t-meta)}
  .db-mv-say{font-size:var(--t-meta);color:var(--color-neutral-600);font-style:italic}
  .db-card-f{display:flex;gap:10px;align-items:center;padding:10px 18px;border-top:1px solid var(--color-divider);font-size:var(--t-meta);color:var(--color-neutral-600)}
  .db-card-f .sp{flex:1}
  .db-empty{font-size:var(--t-body);color:var(--color-neutral-600);margin:0}
  .db-none{color:var(--color-neutral-500)}
  .db-foot{font-size:var(--t-label);color:var(--color-neutral-600);margin:12px 2px 0;line-height:1.6}
  ${''/* THE LIST'S SMALL BAR: their dot amber, yours the accent, the fallback a
         tick and the ground between the two sides ruby — the page's own two
         colours again, so a reader who has learned the marks has learned this. */}
  .db-gap{display:flex;align-items:center;gap:8px;min-width:0}
  .db-bar{position:relative;flex:1;height:6px;min-width:44px;background:var(--color-neutral-100);border-radius:1px;display:block}
  .db-bar b{position:absolute;top:0;height:6px;background:var(--st-ruby-bg)}
  .db-bar i{position:absolute;top:-2px;width:10px;height:10px;border-radius:50%;transform:translateX(-50%);font-style:normal}
  .db-bar i.t{background:var(--st-amber-dot)}
  .db-bar i.y{background:var(--color-accent-600)}
  .db-bar i.s{width:2px;height:12px;border-radius:0;top:-3px;background:var(--color-neutral-500)}
  .db-gap-n{white-space:nowrap;color:var(--color-neutral-600);font-size:var(--t-label);font-variant-numeric:tabular-nums}
  .db-gap-w{color:var(--color-neutral-500);font-size:var(--t-label)}
  .db-move{font-weight:var(--w-title);white-space:nowrap}
  .db-move-you{color:var(--st-amber-fg)}
  .db-move-them{color:var(--accent-ink)}
  .db-move-ok{color:var(--st-green-fg)}
  .db-move-quiet{color:var(--color-neutral-500)}
  @media (max-width:1000px){
    .redline-page .rl-boardpage{display:block;overflow:auto;padding-bottom:40px}
    .db-insp{grid-template-columns:minmax(0,1fr)}
    .db-list,.db-pane{overflow:visible;max-height:none}
    .db-two{grid-template-columns:minmax(0,1fr)}
    .db-two>section+section{border-left:0;border-top:1px solid var(--color-divider)}
    .db-pb-grid{grid-template-columns:minmax(0,1fr)}
  }

  ${''/* ================================================================
         THE ARTIFACT'S COLUMN — THE ROWS AND THEIR VERBS (Young, 21 Sep 2026:
         "REDLine card especially the action buttons do not look like the
         artifact. The image shows how future state should look like")
         ----------------------------------------------------------------
         Every number below is the reference's own (prototype/
         hati-redesign-reference.html: .nego-col, .nego-col-h, .pile-h, .rl,
         .verb, .btn.sm), not a reading of a screenshot. Written LAST in the
         sheet at the same weight as the rules it beats, so it wins by order
         — no !important. Scoped to OUR seat's row (.rl-card-d) and this
         page's own column; the counterparty's boxed card and the contract
         tab keep the shapes further up.

         THE COLUMN IS NOT A CARD ANY MORE: a hairline on its left, white,
         flush with the paper's top. The head is one line — the name, the
         count in mono, Send all filled and Close round a quiet word — over
         the accent rule the reference draws under it.
         A PILE HEADING IS A LABEL, NOT A STRIP: no fill, no edges, micro
         caps, the count in mono at the wall; AWAITING YOU alone is amber
         (the reference's .pile-h.hot), count included.
         A ROW IS THREE LINES at 10px/16px: the clause at body size and
         strong weight with its CHG id in 10px mono at the right; the
         argument at label size; then the verbs LEFT-ALIGNED as small
         buttons — 24px tall, 12px strong, 6px of side padding, a 13px mark,
         a 4px radius and a soft wash on hover — where they were bare words
         at the right wall. Accept, Counter, Edit, Send are the accent;
         Reject and Discard ruby; Ladder and Withdraw quiet.
         THE LEGEND MOVED TO THE CONTROL ROW (rlCtlLegendHtml) and THE
         PROGRESS BAR TO THE COLUMN'S FOOT (.rl-prog) — both drawn where
         the reference draws them, neither deleted. The counterparty's own
         page keeps both in the head, byte for byte. */}
  ${''/* The card is the ASIDE (#rl-side wears .rl-col), not the pane inside it
         — measured; the pane's own rule was answering nothing. */}
  .redline-page #rl-side.rl-col,.redline-page #rl-changes-col{border:0;border-radius:0;
    box-shadow:none;background:var(--color-surface)}
  .redline-page #rl-side.rl-col{border-left:1px solid var(--color-divider)}
  ${''/* AND THE WORKING AREA'S OWN FRAME GOES WITH IT: #rl-grid drew a 1px
         edge and a 4px corner round BOTH columns, which is what kept the
         column looking boxed after the aside's card was off. The reference's
         .nego-grid draws no frame — the paper sits on the page ground and
         the column's own left hairline is the only line. */}
  .redline-page #rl-grid.nego-work{border:0;border-radius:0}
  ${''/* NO GREY SHEET UNDER THE PAPER (Young, 9 Oct 2026, the Paper and
         Counter review, change 3): the column took the canvas's own grey
         (--n-canvas), then Home's ground (--desk-ground, 8 Oct), which read
         as a second sheet under the white one. Their page is this page. On
         this page the column takes no colour of its own — the paper lies on
         the page ground with its soft shadow; width, gap and type unchanged.
         Home's Paper is not this page and keeps its ground. */}
  .redline-page #nego-root,.redline-page #rl-grid.nego-work,.redline-page #rl-doc{background:transparent}
  .redline-page .rl-side{padding:0}
  .redline-page .rl-idx{padding:12px var(--s-4);border-bottom:2px solid var(--accent-solid)}
  .redline-page .rl-idx-top{align-items:center;gap:8px;border-bottom:0;margin-bottom:0}
  .redline-page .rl-idx-title{font-size:var(--t-card);font-weight:var(--w-strong);
    border-bottom:0;padding-bottom:0;margin-bottom:0;line-height:1.3}
  .redline-page .rl-idx-title i{font-family:var(--font-mono);font-size:var(--t-meta);
    font-weight:var(--w-label);color:var(--color-neutral-500);margin-left:2px}
  .redline-page .rl-idx-top .rl-unsent-go,
  .redline-page .rl-idx-top .rl-close-go{margin-bottom:0;height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);
    font-size:var(--t-meta);font-weight:var(--w-label);border-radius:var(--radius)}
  .redline-page .rl-close-go{background:transparent;color:var(--color-neutral-600)}
  .redline-page .rl-close-go:hover:not(:disabled){background:var(--color-neutral-100);
    color:var(--color-text);filter:none}
  .redline-page .rl-close-go:disabled{opacity:.5}
  ${''/* THE ROUND, IN CLOSE ROUND'S OLD SLOT (4 Oct 2026): words, not a button —
         the same height the button had so the head does not move a pixel,
         the meta ink the column's other quiet words wear, nothing to press. */}
  .redline-page .rl-idx-top .rl-round-at{flex:none;display:inline-flex;align-items:center;
    height:var(--ctl-h-sm);white-space:nowrap;font-size:var(--t-meta);font-weight:var(--w-label);
    color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .redline-page .rl-band,.redline-page .rl-band:first-child{background:none;border:0;
    padding:12px var(--s-4) 4px;font-size:var(--t-micro);letter-spacing:.08em;
    color:var(--color-quiet)}
  .redline-page .rl-band b{font-family:var(--font-mono);letter-spacing:0;
    font-weight:var(--w-label);color:inherit}
  .redline-page .rl-band[data-rl-band="awaiting"],
  .redline-page .rl-band[data-rl-band="awaiting"] b{color:var(--st-amber-fg)}
  .redline-page .rl-card-d,.redline-page .rl-card-d:first-child,
  .redline-page .rl-band + .rl-card-d{padding:10px var(--s-4);gap:4px;border-radius:0;
    border-top:0;border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-card-d:hover{background:var(--color-neutral-100)}
  .redline-page .rl-card-d .rl-card-meta{font-size:var(--t-body);font-weight:var(--w-strong);
    line-height:18px}
  .redline-page .rl-card-d .rl-card-id{font-family:var(--font-mono);font-size:var(--t-figure);
    font-weight:var(--w-label);color:var(--color-neutral-500);letter-spacing:0;
    background:none;border:0;padding:0}
  .redline-page .rl-card-d .rl-card-sum{font-size:var(--t-label);line-height:17px;margin-top:0}
  .redline-page .rl-card-d .rl-card-side,
  .redline-page .rl-card-d > .rl-card-side{justify-content:flex-start;gap:2px;margin-top:2px}
  .redline-page .rl-card-d .rl-card-face{justify-content:flex-start;gap:2px}
  .redline-page .rl-card-d .rl-card-face button,
  .redline-page .rl-card-d .rl-card-face button:has(.rl-verb-i){display:inline-flex;
    align-items:center;gap:4px;height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);border-radius:var(--radius);
    font-size:var(--t-meta);font-weight:var(--w-label);line-height:1}
  ${''/* THE VERBS START UNDER THE WORDS (the detail round, 25 Oct 2026: at 1366 Accept · Reject · Counter began
         8px right of the change's name above them): each rung keeps its 8px of side padding for its hover, and
         the row hangs that padding into the card's gutter, so the first mark stands on the words' line */}
  .redline-page .rl-card-d .rl-card-face.rl-card-verbs{margin-left:calc(-1 * var(--pad-ctl-x-sm))}
  ${''/* THE SMALL RUNG, LIKE EVERY OTHER REPEATED ROW (the Compact ladder,
         26 Sep 2026): 22 drawn, 12px at the one label weight, the rung's own
         8px of side padding and its 14px mark. The reference's 24px/600 verb
         was a size of its own; the words and their order are untouched. */}
  ${''/* THE INK IS STATED ON THE PLAIN SELECTOR ONLY — (0,3,1) — so the four
         rules below at (0,4,0) still win for Reject, Discard, Ladder and
         Withdraw, and the locked door keeps its label shade. Written on the
         :has() variant it scored (0,4,1) and painted every verb the accent
         (redline-verify 11 caught it). */}
  .redline-page .rl-card-d .rl-card-face button{color:var(--accent-ink)}
  .redline-page .rl-card-d .rl-card-face button:hover{text-decoration:none;
    background:var(--color-accent-100)}
  .redline-page .rl-card-d .rl-card-face .rl-verb-i{width:var(--btn-ic);height:var(--btn-ic)}
  .redline-page .rl-card-d .rl-card-face .rl-acc{color:var(--accent-ink)}
  .redline-page .rl-card-d .rl-card-face .rl-rej,
  .redline-page .rl-card-d .rl-card-face [data-rl-retract]{color:var(--st-ruby-fg)}
  .redline-page .rl-card-d .rl-card-face .rl-rej:hover,
  .redline-page .rl-card-d .rl-card-face [data-rl-retract]:hover{background:var(--st-ruby-bg)}
  ${''/* ---- THE PICKED CARD (owner, 27 Oct 2026, round 9 of the Legora rounds) ----
         On our seat's live ask of theirs the suggested answer leads as the
         row's ONE filled button — the product's filled ink, white word and
         mark — Accept beside it, and the rest behind More ▾. The fold is
         display:contents so an opened row lays out exactly as the old face
         did; [hidden] still wins over it. More's chevron follows
         aria-expanded, so the control says its own state. Written LAST in
         this sheet, AND on .rl-card-face.rl-card-verbs (both names of the one
         span), so the lead's white outweighs the pile's five-class verb ink
         (measured in the bench: .rl-pile ... button.rl-verb-ai won at four). */}
  .redline-page .rl-card-d .rl-card-face.rl-card-verbs button.rl-verb-lead{background:var(--accent-fill,#1d1d1f);
    color:#fff;border-radius:999px;padding:3px 11px}
  ${''/* THE ROW PULLS ITSELF one control-pad LEFT (rule above, 6138) so bare
         words' glyphs sit at the card's 16px while their hover wash has room.
         A lead that is PAINTED AT REST must give that margin back, or its box
         stands 8px from the card's edge — the tidy sweep's own catch,
         27 Oct 2026. First-child only: the lead always leads. */}
  .redline-page .rl-card-d .rl-card-face.rl-card-verbs > button.rl-verb-lead:first-child{margin-left:var(--pad-ctl-x-sm)}
  .redline-page .rl-card-d .rl-card-face.rl-card-verbs button.rl-verb-lead:hover{text-decoration:none;
    background:var(--accent-fill,#1d1d1f);filter:brightness(1.15)}
  .redline-page .rl-card-d .rl-card-face.rl-card-verbs button.rl-fold-btn{color:var(--color-neutral-600)}
  .redline-page .rl-card-d .rl-card-face .rl-fold-btn::after{content:" ▾"}
  .redline-page .rl-card-d .rl-card-face .rl-fold-btn[aria-expanded="true"]::after{content:" ▴"}
  .redline-page .rl-card-d .rl-card-more{display:contents}
  .redline-page .rl-card-d .rl-card-more[hidden]{display:none}
  .redline-page .rl-card-d .rl-card-face [data-rl-ladder],
  .redline-page .rl-card-d .rl-card-face [data-rl-ask-review],
  .redline-page .rl-card-d .rl-card-face [data-nego-withdraw]{color:var(--color-neutral-600)}
  .redline-page .rl-card-d .rl-card-face [data-rl-ladder]:hover,
  .redline-page .rl-card-d .rl-card-face [data-rl-ask-review]:hover,
  .redline-page .rl-card-d .rl-card-face [data-nego-withdraw]:hover{background:var(--color-neutral-100);
    color:var(--color-text)}
  ${''/* The reference's .rl.quiet: a settled or refused row keeps its size and
         drops its ink. rl-card-quiet is already stamped by the row builder. */}
  .redline-page .rl-card-d.rl-card-quiet .rl-card-meta,
  .redline-page .rl-card-d.rl-card-quiet .rl-card-sum{color:var(--color-neutral-500)}
  ${''/* THE KEY ON THE CONTROL ROW, beside the readings, naming the two
         parties (the reference's own placement). The plain-text key rides
         the hover. Folds on the row's last two rungs like every other word. */}
  ${""/* THE CLOTHES FOLLOW THE BUILDER: their page draws the same key on its
         head's control row (Mirror, 28 Sep 2026), outside .redline-page. */}
  .redline-page .rl-ctl-legend,.pw-id .rl-ctl-legend{display:inline-flex;align-items:center;gap:12px;margin-left:6px;
    font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap;flex:none}
  .redline-page .rl-ctl-legend span,.pw-id .rl-ctl-legend span{display:inline-flex;align-items:center;gap:4px}
  ${''/* It folds on the LITE rung — before any word does — so a row that
         fits with the legend gone keeps its words (nego-redesign 12, 1280). */}
  .redline-page .rl-tabrow-lite .rl-ctl-legend,
  .redline-page .rl-tabrow-half .rl-ctl-legend,
  .redline-page .rl-tabrow-tight .rl-ctl-legend{display:none}
  ${''/* THE PROGRESS PILE, at the foot of the piles (the reference's last
         .pile): a heading, the bar, one sentence. */}
  .redline-page .rl-prog{padding:0 0 16px}
  .redline-page .rl-prog-b{padding:4px var(--s-4) 0;font-size:var(--t-label);color:var(--color-neutral-600)}
  .redline-page .rl-prog .rl-idx-bar{margin:0 0 6px;height:6px;border-radius:3px;
    background:var(--color-neutral-100)}

  ${''/* ================================================================
         THE ARTIFACT'S CLAUSE PANEL (Young, 21 Sep 2026: "make the ladder
         panel match the artifact too")
         ----------------------------------------------------------------
         The reference's .cp-panel / .cp-h / .cp-sec / .ladder / .scale, at
         the same weight as the rules they beat, winning by order. The panel
         is FLUSH like the column (no card, no corner, a hairline on its
         left); the shared head keeps its label (the test that asks which
         panel this is reads it), the ✕ and the type stepper, and goes quiet;
         each clause's own head row is name · "N rungs" chip · Edit with
         Copilot (.rl-cp-clhead, the door in the ladder posture only); every
         section is 12/16 over a hairline under a micro-caps label; a rung is
         a bordered row with its figure in mono at the right and the two
         moves the paper shows washed in the accent; the scale is a 2px line
         with 14px dots and mono labels under them. THE POSTURE IS UNCHANGED:
         the chip's panel is still the ladder and its tail (15 Sep), the
         pencil's the whole clause. */}
  .redline-page .rl-col.rl-cp,.redline-page #rl-cp{border:0;border-left:1px solid var(--color-divider);
    border-radius:0;box-shadow:none;background:var(--color-surface)}
  .redline-page .rl-cp-head{padding:8px 16px 0;border-bottom:0;gap:8px}
  .redline-page .rl-cp-label{font-size:var(--t-micro);letter-spacing:.08em;font-weight:var(--w-strong);
    color:var(--color-quiet)}
  .redline-page .rl-cp-body{padding:0}
  .redline-page .rl-cp-clhead{display:flex;align-items:center;gap:8px;min-width:0;
    padding:4px 16px 12px;border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-cp-clhead .rl-cp-clname{margin:0;font-size:var(--t-card);min-width:0;
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .redline-page .rl-cp-rungs{display:inline-flex;align-items:center;gap:4px;flex:none;
    font-size:var(--t-micro);font-weight:var(--w-label);color:var(--color-quiet);
    border:1px solid var(--rule-strong);border-radius:10px;padding:0 7px;height:18px;
    background:var(--color-surface);white-space:nowrap}
  .redline-page .rl-cp-rungs svg{width:11px;height:11px;flex:none}
  .redline-page .ui-btn.rl-cp-hd-edit{margin-left:auto;flex:none;height:var(--ctl-h-sm);min-height:0;padding:0 var(--pad-ctl-x-sm);
    font-size:var(--t-meta);font-weight:var(--w-label);gap:4px}
  .redline-page .rl-cp:not(.is-ladder) .rl-cp-hd-edit{display:none}
  .redline-page .rl-cp-sec{margin:0;padding:12px 16px;border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-cp-h{margin:0 0 8px;font-size:var(--t-micro);letter-spacing:.08em;
    color:var(--color-quiet)}
  .hb-cv-deal .rl-cp-src ol.rl-ladder,.redline-page .rl-cp-src ol.rl-ladder,
  .redline-page ol.rl-ladder{display:flex;flex-direction:column;gap:6px;margin:0}
  .redline-page .rl-rung-row{padding:6px 8px;border:1px solid var(--color-divider);
    border-radius:var(--radius)}
  .redline-page .rl-rung-row:last-child{border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-rung-row::before,.redline-page .rl-rung-row::after{display:none}
  .redline-page .rl-rung-row.rl-rung-win{background:var(--color-accent-100);
    border-color:var(--color-accent-300);margin-inline:0;padding-inline:8px}
  .redline-page .rl-rung-n{font-family:var(--font-mono);font-size:var(--t-micro);font-weight:var(--w-strong);
    color:var(--color-quiet);min-width:24px}
  .redline-page .rl-rung-fig{flex:none;font-family:var(--font-mono);font-size:var(--t-micro);
    font-weight:var(--w-strong);color:var(--color-text)}
  .redline-page .rl-rung-who{font-size:var(--t-label)}
  .redline-page .rl-rung-when{margin-left:auto}
  .redline-page .rl-rung-when + .rl-rung-fig{margin-left:0}
  .hb-cv-deal .rl-scale,.redline-page .rl-scale{margin:10px 4px 4px;padding:0}
  .hb-cv-deal .rl-sc-line,.redline-page .rl-sc-line{height:28px;border-bottom:0;margin:0}
  .hb-cv-deal .rl-sc-line::before,.redline-page .rl-sc-line::before{content:'';position:absolute;left:0;right:0;top:12px;height:2px;
    background:var(--rule-strong)}
  .hb-cv-deal .rl-sc-tick,.redline-page .rl-sc-tick,.hb-cv-deal .rl-sc-zone,.redline-page .rl-sc-zone{display:none}
  .hb-cv-deal .rl-sc-mark,.redline-page .rl-sc-mark,.hb-cv-deal .rl-sc-mark.rl-sc-below,.redline-page .rl-sc-mark.rl-sc-below{top:24px;bottom:auto;background:none;
    padding:0;font-family:var(--font-mono);font-size:10px;font-weight:var(--w-label);
    color:var(--color-quiet);line-height:1.2}
  .hb-cv-deal .rl-sc-mark::after,.redline-page .rl-sc-mark::after,.hb-cv-deal .rl-sc-mark.rl-sc-below::after,.redline-page .rl-sc-mark.rl-sc-below::after{bottom:auto;top:-18px;
    width:14px;height:14px;box-sizing:border-box;border:2px solid var(--color-neutral-500);
    background:var(--color-surface)}
  .hb-cv-deal .rl-sc-them::after,.redline-page .rl-sc-them::after{border-color:var(--st-amber-dot);background:var(--st-amber-dot)}
  .hb-cv-deal .rl-sc-you::after,.redline-page .rl-sc-you::after{border-color:var(--color-accent-600);background:var(--color-accent-600)}
  .hb-cv-deal .rl-sc-grey::after,.redline-page .rl-sc-grey::after{border-color:var(--color-neutral-500);background:var(--color-surface)}
  .hb-cv-deal .rl-sc-std::after,.redline-page .rl-sc-std::after{border-color:var(--color-accent-600);background:var(--color-surface)}
  .hb-cv-deal .rl-sc-fb::after,.redline-page .rl-sc-fb::after{border-color:var(--color-accent-600);background:var(--color-accent-600)}
  .hb-cv-deal .rl-sc-note,.redline-page .rl-sc-note{margin:14px 0 0}
  ${''/* THREE LABEL ROWS UNDER ONE LINE. The reference's demo has three
         distinct figures; a real clause has five readings that often
         COINCIDE (a standard equal to its fallback, our figure equal to
         theirs), and two words at one x print over each other. So the
         standard and their figure sit on row one, the fallback and ours on
         row two, the agreed R0 on row three — a dot at the same value is the
         same value, and stays where it is. */}
  .hb-cv-deal .rl-sc-mark.rl-sc-fb,.redline-page .rl-sc-mark.rl-sc-fb,.hb-cv-deal .rl-sc-mark.rl-sc-you,.redline-page .rl-sc-mark.rl-sc-you{top:38px}
  .hb-cv-deal .rl-sc-mark.rl-sc-fb::after,.redline-page .rl-sc-mark.rl-sc-fb::after,.hb-cv-deal .rl-sc-mark.rl-sc-you::after,.redline-page .rl-sc-mark.rl-sc-you::after{top:-32px}
  .hb-cv-deal .rl-sc-mark.rl-sc-below,.redline-page .rl-sc-mark.rl-sc-below{top:52px}
  .hb-cv-deal .rl-sc-mark.rl-sc-below::after,.redline-page .rl-sc-mark.rl-sc-below::after{top:-46px}
  .redline-page .rl-fig-sec .rl-scale{margin-bottom:38px}
  .redline-page .rl-pbook{display:flex;flex-wrap:wrap;column-gap:16px;row-gap:6px;font-size:var(--t-label)}
  .redline-page .rl-pbook > span:not(.rl-pb-prec){color:var(--color-neutral-500);margin-right:-11px}
  .redline-page .rl-figrow{margin-top:10px}
  .redline-page .rl-figrow input[type=number]{width:90px}

  ${''/* ---- THE CONTROL ROW READS LIKE THE DOCUMENT TAB'S (Young, 7 Oct 2026:
         "image 1 needs to be like image 2") ---- the row sits on the page
         ground, not a white band; Deal board is a TAB beside Redlined (resting
         grey, lit with the accent rule), not an accent link; the seat switch
         is a quiet outlined pair whose lit half takes the brand's soft wash
         rather than a dark fill; "needs you" and "All negotiations" are the
         outlined everyday buttons the Document tab's row uses. The id lifts
         each rule over the scoped ones above without !important. */}
  ${''/* …AND BOTH ARE WHITE AGAIN (SAP benchmark, batch 3, 9 Oct 2026): the
         contract's head went back to a white band, as drawn, so the row that
         reads like the Document tab's is white with it — Focus still mimics
         the Document tab (focus-mimics-document 5b), and the head reads the
         same on both pages (Young, 12 Sep). */}
  #view-redline .rl-tabrow{background:var(--color-surface)}
  ${''/* THE WHOLE TOP IS WHITE (owner, 10 Oct 2026: "the entire top bar is
         supposed to be White like in the documents tab") — the title row sat
         on the page ground above the white tab row. */}
  #view-redline .room-head{background:var(--color-surface)}
  ${''/* ---- NEGOTIATE AS DRAWN (SAP benchmark, batch 4, owner 9 Oct 2026:
         "Keep the Name Redline otherwise, build") ---- the facts strip steps
         aside as on the Document tab, so the paper starts higher; the two
         parties' colour keys leave the tab row for a thin row of their own
         under it; the way back stands left of the name ("in-head", see
         shellCrumbAdopt) and reads as a quiet link. */}
  #view-redline .room-facts{display:none}
  #view-redline .rl-keyrow{flex:none;display:flex;align-items:center;background:var(--color-surface);
    padding:7px var(--s-6);box-shadow:inset 0 -1px var(--color-divider)}
  #view-redline .rl-keyrow .rl-ctl-legend{margin:0;font-size:var(--t-meta)}
  #view-redline .room-name > .room-crumb-back.in-head{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:4px;flex:none;
    background:none;border:0;padding:0 10px 0 0;margin:0;font:inherit;font-size:var(--t-body);font-weight:var(--w-label);color:var(--accent-ink);cursor:pointer;white-space:nowrap}
  #view-redline .room-name > .room-crumb-back.in-head .crumb-ring{display:inline-grid;place-items:center;border:0;width:auto;height:auto;background:none}
  #view-redline .room-name > .room-crumb-back.in-head svg{width:12px;height:12px}
  #view-redline .room-name > .room-crumb-back.in-head:hover .crumb-back-word{text-decoration:underline}
  #view-redline .room-name > .room-crumb-back.in-head:focus-visible{outline:2px solid var(--focus-color,var(--color-accent-600));outline-offset:2px;border-radius:var(--radius)}
  #view-redline .rl-boardseg{height:auto;align-self:stretch;padding:0 14px;color:var(--color-neutral-600);
    font-weight:var(--w-label);background:none;border-radius:0;box-shadow:none}
  #view-redline .rl-boardseg:hover{color:var(--color-text);background:none}
  #view-redline .rl-boardseg.on{color:var(--color-text);font-weight:var(--w-title);background:none;
    box-shadow:inset 0 -2px var(--accent-solid)}
  #view-redline .rl-actions .rl-segwrap{background:var(--color-surface);border:1px solid var(--btn-edge);
    border-radius:var(--radius);height:var(--ctl-h);overflow:hidden}
  #view-redline .rl-actions .rl-segwrap .rl-seg{color:var(--color-neutral-600);font-weight:var(--w-label);background:none}
  #view-redline .rl-actions .rl-segwrap .rl-seg.on{background:var(--color-accent-100);color:var(--accent-ink);font-weight:var(--w-strong)}
  #view-redline .rl-head .rl-needs,#view-redline .rl-head .rl-livelist{height:var(--ctl-h);min-height:0;
    padding:0 var(--pad-ctl-x);border:1px solid var(--btn-edge);background:var(--color-surface);
    border-radius:var(--radius);font-size:var(--t-body);font-weight:var(--w-strong);align-self:center}
  #view-redline .rl-head .rl-needs:hover,#view-redline .rl-head .rl-livelist:hover{border-color:var(--color-accent);
    text-decoration:none;background:var(--color-surface)}

  ${''/* ---- ONE PAPER EVERYWHERE: THE HOME PAPER (owner, 8 Oct 2026: "i am
         choosing the home paper" … "the background also needs to be exactly
         like the home page redlined version. No differences at all") ----
         Home's Redlined paper is this page's own markup (redlineDocHtml) drawn
         WITHOUT the .redline-page rules; measured element by element on
         8 Oct, these are the properties those rules changed. Here they are
         put back to Home's values, on our seat and theirs (.redline-page wraps
         both), so the paper reads the same on every screen. The gap above
         the sheet is Home's too (29px); the ground is NOT
         (Young, 9 Oct 2026, change 3 — see "NO GREY SHEET" above). The
         reader's A⁻/A⁺ still scales it: every size runs on --doc-scale. */}
  .redline-page #rl-doc .nego-scroll{padding-top:29px}
  .redline-page .nego-pane article.nego-doc.rl-paper,.redline-page article.nego-doc.rl-paper{--rl-paper-pad:38px;max-width:720px;padding:34px 38px 44px;
    box-shadow:var(--n-shadow-card)}
  ${''/* The type is Home's too, except where the contract wears a design ([data-doc-body]): a design keeps its own type. */}
  .redline-page :not([data-doc-body]) > article.nego-doc.rl-paper{font-size:calc(14px * var(--doc-scale,1));line-height:1.72;color:#222a33}
  .redline-page article.nego-doc .pg-corner{display:none}
  .redline-page :not([data-doc-body]) > article.nego-doc .rl-paper-title{font-size:calc(20px * var(--doc-scale,1));font-weight:var(--w-strong);letter-spacing:-.01em}
  .redline-page :not([data-doc-body]) > article.nego-doc .rl-paper-sub{font-size:calc(13px * var(--doc-scale,1))}
  .redline-page article.nego-doc .nego-clause.rl-clause{margin:0 0 22px;padding:10px var(--s-3)}
  .redline-page article.nego-doc .rl-clause.is-changed::after,
  .redline-page article.nego-doc .rl-front.is-changed::after{display:none}
  .redline-page article.nego-doc .rl-clause-top{display:block}
  .redline-page article.nego-doc .rl-clause-h{margin:0;line-height:1.72}
  .redline-page :not([data-doc-body]) > article.nego-doc .rl-clause-h{letter-spacing:-.01em;color:var(--color-doc-text)}
  .redline-page :not([data-doc-body]) > article.nego-doc :is(.rl-front,.nego-body,.rl-paper-foot,.rl-sigline,.rl-sigrule){font-size:calc(14px * var(--doc-scale,1));line-height:1.72;color:inherit}
  .redline-page :not([data-doc-body]) > article.nego-doc :is(.rl-line,.nego-body p){line-height:1.72;color:inherit}
  .redline-page article.nego-doc .rl-rung{display:inline-block;margin:0;padding:0;border-radius:0;background:none;
    font:inherit;font-weight:var(--w-body,400);letter-spacing:normal;text-transform:none;color:inherit;max-width:none}
  ${''/* Reading an older move is a live state, not decoration: its label keeps the ruby. */}
  .redline-page article.nego-doc .rl-rung.rl-rung-reading{padding:0 4px;border-radius:var(--radius);background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  ${''/* PILES (round 9 of the redesign, 17 Oct 2026): the row says who and when at its right
         wall, the reference riding its hover; the reason they gave under the change, in their
         words, two lines at most; what is settled this round folds behind its heading */}
  .redline-page .rl-card-d .rl-card-id{display:none}
  .redline-page .rl-card-by{margin-left:auto;flex:none;font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap}
  .redline-page .rl-card-d .rl-card-sumw{grid-column:1 / -1;grid-row:2;min-width:0}
  .redline-page .rl-card-whyq{margin-top:2px;font-size:var(--t-meta);font-style:italic;line-height:1.45;color:var(--color-neutral-600);
    display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
  .redline-page button.rl-band-fold{width:100%;box-sizing:border-box;border-left:0;border-right:0;font-family:inherit;text-align:left;cursor:pointer}
  .redline-page button.rl-band-fold:hover{color:var(--color-text)}
  .redline-page button.rl-band-fold i{font-style:normal;flex:none}
  .redline-page #rl-changes-col:not(.rl-settled-open) .rl-card-quiet{display:none}
  ${''/* ---- PILES, AS DRAWN (round 9's gaps, 18 Oct 2026) ----
         THE HEAD: Redlines N with Notes and who is here on its line, the round
         under it, Send all and Ask for review under that — one flex row that
         breaks at .rl-idx-br. No accent rule under it: the piles start. */}
  .redline-page .rl-idx{border-bottom:0;padding-bottom:6px}
  .redline-page .rl-idx-top{flex-wrap:wrap;row-gap:6px}
  .redline-page .rl-idx-top > .rl-idx-br{flex-basis:100%;height:0;margin:0;padding:0}
  .redline-page .rl-idx-top > .rl-idx-br + .rl-idx-br{display:none}
  .redline-page .rl-idx-top > .rl-idx-br:last-child{display:none}
  .redline-page .rl-idx-top .rl-round-at{height:auto;line-height:1.4;white-space:normal}
  ${''/* ---- THE HEAD IN TWO LINES (owner, 20 Oct 2026: "so much space is lost
         here. Optimize this space so that the cards get more screen space") ----
         Every part stays: "Redlines N · Round 1 · since 10 Sept" with Notes and
         who is here on ONE line, Send all and Ask for review on the next. The
         first break goes, the round rides beside the name in the meta voice,
         and the head's padding tightens. Order, not markup: the checks still
         find every part inside .rl-idx-top. */}
  .redline-page .rl-idx{padding-top:8px;padding-bottom:2px}
  .redline-page .rl-idx-top{row-gap:6px}
  .redline-page .rl-idx-top > *{order:7}
  .redline-page .rl-idx-top > .pd-back{order:0}
  .redline-page .rl-idx-top > .rl-idx-title{order:1}
  .redline-page .rl-idx-top > .rl-round-at{order:2;flex:0 1 auto;min-width:0;font-size:var(--t-label);color:var(--color-neutral-600)}
  .redline-page .rl-idx-top > .rl-idx-sp{order:3}
  .redline-page .rl-idx-top > .rl-head-notes{order:4}
  .redline-page .rl-idx-top > .rl-head-here{order:5}
  .redline-page .rl-idx-top > .rl-idx-br:not(.rl-idx-br ~ .rl-idx-br){display:none}
  .redline-page .rl-idx-top > .rl-idx-br ~ .rl-idx-br{order:6}
  .redline-page .rl-head-notes,.redline-page .rl-head-review,.redline-page .rl-head-deal{flex:none;display:inline-flex;align-items:center;gap:5px;
    height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);border:1px solid var(--btn-edge);border-radius:var(--radius);
    background:var(--color-surface);color:var(--color-text);font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);
    white-space:nowrap;cursor:pointer}
  .redline-page .rl-head-notes:hover,.redline-page .rl-head-deal:hover,.redline-page .rl-head-review:hover:not(:disabled){border-color:var(--accent-ink);color:var(--accent-ink)}
  .redline-page .rl-head-review:disabled{opacity:.5;cursor:not-allowed}
  .redline-page .rl-head-notes svg,.redline-page .rl-head-review svg,.redline-page .rl-head-deal svg{width:13px;height:13px;flex:none}
  .redline-page .rl-head-notes b{font-weight:var(--w-body);font-size:var(--t-label);font-variant-numeric:tabular-nums;color:var(--color-neutral-600)}
  ${''/* "Redlines 4": the count beside the name, as the piles' heads and Notes
         carry theirs (round 9's gaps, second pass) — CHAMBERS (21 Oct 2026):
         a plain number, no pill */}
  .redline-page .rl-idx-title i{font-style:normal;margin-left:4px;font-family:inherit;font-size:var(--t-label);font-weight:var(--w-body);
    font-variant-numeric:tabular-nums;color:var(--color-neutral-600)}
  .redline-page .rl-head-here{flex:none;display:inline-flex;align-items:center;gap:6px;font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap}
  .redline-page .rl-head-here:not(:has(.pz-row)){display:none}
  .redline-page .rl-head-here .pz-row{height:auto}
  ${''/* EACH PILE ITS OWN BOX: a grey band naming it with its count in a pill,
         the rows under it on hairlines, the settled fold a box of its own. */}
  ${''/* only round the piles: an empty column keeps the head's one left edge
         (the owner's 10 Sep alignment, redline-verify 23) */}
  .redline-page #rl-changes:has(> .rl-pile){padding:4px 12px 12px}
  .redline-page .rl-pile{border:1px solid var(--color-divider);border-radius:var(--radius-lg);background:var(--color-surface);
    margin:0 0 10px;overflow:hidden}
  .redline-page .rl-pile > .rl-band,.redline-page .rl-pile > .rl-band:first-child{display:flex;align-items:center;gap:8px;margin:0;
    padding:8px 12px;background:var(--color-neutral-100);border:0;border-bottom:1px solid var(--color-divider);
    font-size:var(--t-label);font-weight:var(--w-strong);letter-spacing:0;text-transform:none;color:var(--color-text)}
  .redline-page .rl-pile > .rl-band b{margin-left:auto;font-family:inherit;font-size:var(--t-label);font-weight:var(--w-body);
    font-variant-numeric:tabular-nums;color:var(--color-neutral-600)}  ${''/* a plain number (Chambers) */}
  .redline-page .rl-pile > .rl-band[data-rl-band="awaiting"]{color:var(--st-amber-fg)}
  .redline-page .rl-pile > .rl-band[data-rl-band="awaiting"] b{color:var(--st-amber-fg)}
  .redline-page .rl-pile.rl-pile-quiet > .rl-band{border-bottom:0;background:var(--color-surface)}
  .redline-page .rl-pile > .rl-band .rl-band-acts{display:inline-flex;align-items:center;gap:10px;flex:none;margin-left:4px}
  .redline-page .rl-pile > .rl-band .rl-band-act{border:0;background:none;padding:0;font:inherit;font-weight:var(--w-label);
    color:var(--accent-ink);cursor:pointer;white-space:nowrap}
  .redline-page .rl-pile > .rl-band .rl-band-act:hover{text-decoration:underline}
  .redline-page #rl-changes-col.rl-settled-open .rl-pile.rl-pile-quiet > .rl-band{border-bottom:1px solid var(--color-divider)}
  .redline-page .rl-pile > .rl-card-d:last-child{border-bottom:0}
  .redline-page .rl-pile .rl-card-d,.redline-page .rl-pile .rl-band + .rl-card-d{padding:10px 12px}
  ${''/* THE ROW: the clause, "2 notes" beside it, who and when at the wall; the
         changed words with their marks; their reason; the lock line; the verbs
         from the left, as drawn. */}
  .redline-page .rl-pile .rl-card-metarow{gap:8px}
  .redline-page .rl-pile .rl-card-metarow > .rl-card-meta{flex:0 1 auto}
  .redline-page .rl-pile .rl-card-metarow > .rl-card-notes{order:1}
  .redline-page .rl-pile .rl-card-metarow > .rl-card-by{order:2;max-width:55%;overflow:hidden;text-overflow:ellipsis}
  .redline-page .rl-card-notes .rl-card-notes-w{font-weight:var(--w-label);margin-left:-1px}
  ${''/* ONE LINE A ROW, EVERY ROW ONE HEIGHT (owner, 19 Oct 2026: "bring back the previous
         uniform sized redline cards"): the changed words on one line, cut with …, as the
         argument line was; the paper carries the whole wording, the hover the argument */}
  .redline-page .rl-card-d .rl-card-sum.rl-card-ex{white-space:normal;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;
    color:var(--color-text);font-size:var(--t-meta);line-height:1.5}
  .redline-page .rl-card-ex del{color:var(--st-ruby-fg);text-decoration:line-through}
  .redline-page .rl-card-ex ins{color:var(--accent-ink);text-decoration:underline;text-underline-offset:2px}
  .redline-page .rl-card-ex .rl-card-ex-tag{color:var(--color-neutral-600);font-size:var(--t-label)}
  .redline-page .rl-card-d.rl-card-quiet .rl-card-sum.rl-card-ex{color:var(--color-neutral-500)}
  .redline-page .rl-card-lock{display:flex;align-items:center;gap:6px;margin-top:6px;padding:5px 8px;border-radius:var(--radius);
    background:var(--color-neutral-100);font-size:var(--t-label);color:var(--color-neutral-600)}
  .redline-page .rl-card-lock .rl-card-lock-i{flex:none}
  .redline-page .rl-card-lock .rl-lock-mono{flex:none;width:18px;height:18px;border-radius:50%;display:inline-grid;place-items:center;
    background:transparent;border:1px solid var(--st-amber-line);color:var(--st-amber-fg);font-size:9px;font-weight:var(--w-title)}
  .redline-page .rl-card-lock .rl-card-lock-say{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .redline-page .rl-card-lock .rl-card-lock-ask{flex:none;border:0;background:none;padding:0;font:inherit;font-weight:var(--w-strong);
    color:var(--accent-ink);cursor:pointer}
  .redline-page .rl-card-lock .rl-card-lock-ask:hover{text-decoration:underline}
  .redline-page .rl-card-lock .rl-card-lock-asked{flex:none;font-weight:var(--w-label)}
  .redline-page .rl-pile .rl-card-d > .rl-card-side{justify-content:flex-start}
  .redline-page .rl-card-face .rl-sg-back{color:var(--color-text)}
  ${''/* EVERY LIVE VERB ON A PILE'S ROW WEARS THE ACCENT INK (round 9's gaps,
         third pass, as drawn): Counter and Edit leave Jambo's violet (the
         editor they open says its own costs), Ladder and Review leave the
         grey; Reject and Discard last stay red. Scoped to the piles, at one
         more class than the rules they answer, light and dark alike. */}
  .redline-page .rl-pile .rl-card-d .rl-card-verbs button.rl-verb-ai,
  .redline-page .rl-pile .rl-card-d .rl-card-face [data-rl-ladder],
  .redline-page .rl-pile .rl-card-d .rl-card-face [data-rl-ask-review],
  .redline-page .rl-pile .rl-card-d .rl-card-face .rl-sg-back{color:var(--accent-ink)}
  ${''/* THE PICKED CARD'S LEAD KEEPS ITS WHITE INSIDE A PILE TOO (27 Oct 2026):
         the rule above dresses every Copilot door in a pile with the accent at
         five classes, which is one more than the lead's base rule carries —
         measured in the bench as green-on-ink. Stated here, after it and at
         its own weight plus one, by SCOPE and never !important. */}
  .redline-page .rl-pile .rl-card-d .rl-card-face.rl-card-verbs button.rl-verb-lead{color:#fff}
  .redline-page .rl-pile .rl-card-d .rl-card-face [data-rl-ladder]:hover,
  .redline-page .rl-pile .rl-card-d .rl-card-face [data-rl-ask-review]:hover,
  .redline-page .rl-pile .rl-card-d .rl-card-face .rl-sg-back:hover{background:var(--color-accent-100);color:var(--accent-ink)}
  ${''/* …and a dead door keeps the label shade there too (the clause held by a
         colleague): the same specificity, later in the sheet — scope, not weight */}
  .redline-page .rl-pile .rl-card-d .rl-card-verbs button.is-locked{color:var(--color-neutral-600)}
  ${''/* the settled fold is drawn as its pile's head alone, with its count — no chevron */}
  .redline-page .rl-pile-quiet .rl-band-fold i{display:none}
  ${''/* ---- THE NOTES IN THE SAME PANEL (round 9's gaps, second pass) ----
         Notes pressed: the button wears the accent edge; the body is a tab
         row (a lock on Internal, a count pill on each, ‹ Redlines at its end),
         the notes as face · line · bubble, and the box with Post. The verbs
         under a note show on hover or focus, and always on a touch screen. */}
  .redline-page .rl-head-notes.is-on,.redline-page .rl-head-deal.is-on{border-color:var(--accent-ink);color:var(--accent-ink)}
  ${''/* "Here now", as drawn (round 9's gaps, third pass): filled circles, one
         colour per person (the face's pz-t-N, the house's avatar tone),
         overlapping, white initials; following wears a ring */}
  .redline-page .rl-head-here .pz-row{margin-left:4px}
  .redline-page .rl-head-here .pz-face{width:22px;height:22px;font-size:9.5px;font-weight:var(--w-strong);color:#fff;
    border:2px solid var(--color-surface);margin-left:-6px;background:var(--accent-solid)}
  .redline-page .rl-head-here .pz-face:first-child{margin-left:0}
  .redline-page .rl-head-here .pz-face.pz-t-1{background:var(--alt-ink)}
  .redline-page .rl-head-here .pz-face.pz-t-2{background:var(--st-amber-fg)}
  .redline-page .rl-head-here .pz-face.pz-t-3{background:#5B3F9A}
  .redline-page .rl-head-here .pz-face.pz-t-4{background:var(--st-gray-fg)}
  .redline-page .rl-head-here button.pz-face.is-following{box-shadow:0 0 0 2px var(--accent-solid);border-color:var(--color-surface)}
  ${''/* the ladder under its row on the face (round 9's gaps, third pass): the
         clause panel's own sections, inset under the verbs, one row at a time */}
  .redline-page .rl-row-ladder{margin:8px 0 2px;border:1px solid var(--color-divider);border-radius:var(--radius-lg);background:var(--color-surface);overflow:hidden}
  .redline-page .rl-row-ladder .rl-cp-sec{padding:10px 12px}
  .redline-page .rl-row-ladder .rl-cp-sec:last-child{border-bottom:0}
  .redline-page .rl-ladder-verb[aria-expanded="true"]{text-decoration:underline;text-underline-offset:3px}
  .redline-page #nego-cards.is-notes{padding:0}
  .redline-page .rl-fn{display:block;padding:0 12px 12px}
  .redline-page .rl-fn-tabs{display:flex;align-items:flex-end;gap:2px;border-bottom:1px solid var(--color-divider);margin:0 0 10px;min-width:0}
  .redline-page .rl-fn-tab{flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;
    border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:none;font:inherit;font-size:var(--t-meta);
    font-weight:var(--w-label);color:var(--color-neutral-600);cursor:pointer;white-space:nowrap}
  .redline-page .rl-fn-tab:hover{color:var(--color-text)}
  .redline-page .rl-fn-tab.on{color:var(--accent-ink);border-bottom-color:var(--accent-solid);font-weight:var(--w-strong)}
  /* THE NOTES' ICONS HAVE ONE SIZE ON EVERY PAGE (beta test, 2 Dec 2026: on their page the room pills' eye and lock had
     none — the size rules were all scoped to our new look — and filled the panel) */
  .rl-np-i{width:12px;height:12px;flex:none}
  /* the room pill's count stands apart from its name on every page, as on ours */
  .rl-np-room > i{flex:none;font-style:normal;font-weight:400;opacity:.75}
  .rl-np-room > .rl-np-nm{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .redline-page .rl-fn-tab .rl-np-i{width:12px;height:12px;flex:none}
  .redline-page .rl-fn-tab-w{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .redline-page .rl-fn-tab b{flex:none;min-width:18px;height:18px;padding:0 5px;border-radius:9px;display:inline-grid;place-items:center;
    background:var(--color-neutral-100);color:var(--color-neutral-600);font-size:var(--t-label);font-weight:var(--w-title);font-variant-numeric:tabular-nums}
  .redline-page .rl-fn-sp{flex:1 1 0;min-width:4px}
  .redline-page .rl-fn-back{flex:none;align-self:center;border:0;background:none;padding:0 2px;font:inherit;font-size:var(--t-meta);
    color:var(--color-neutral-600);cursor:pointer;white-space:nowrap}
  .redline-page .rl-fn-back:hover{color:var(--accent-ink)}
  .redline-page .rl-fn-only{display:flex;align-items:baseline;gap:6px;margin:-4px 0 10px;font-size:var(--t-meta);color:var(--color-neutral-600);min-width:0}
  .redline-page .rl-fn-only b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-text);font-weight:var(--w-strong)}
  .redline-page .rl-fn-only span{flex:none}
  .redline-page .rl-fn-all{margin-left:auto;flex:none;border:0;background:none;padding:0;font:inherit;color:var(--accent-ink);cursor:pointer;white-space:nowrap}
  .redline-page .rl-fn-all:hover{text-decoration:underline}
  .redline-page .rl-fn-list{display:block}
  .redline-page .rl-fn-thread{margin:0 0 10px;padding:0;border:0;background:none}
  .redline-page .rl-fn-note{display:flex;gap:8px;align-items:flex-start;margin:0 0 8px}
  .redline-page .rl-fn-note.is-reply{margin-left:28px}
  .redline-page .rl-fn-face{flex:none;width:20px;height:20px;border-radius:50%;display:inline-grid;place-items:center;margin-top:1px;
    background:transparent;border:1px solid var(--rule-strong);color:var(--color-quiet);font-size:9px;font-weight:var(--w-title)}
  .redline-page .rl-fn-note.is-them .rl-fn-face{border-color:var(--st-amber-line);color:var(--st-amber-fg)}
  .redline-page .rl-fn-main{flex:1;min-width:0}
  .redline-page .rl-fn-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 5px;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.5}
  .redline-page .rl-fn-line b{color:var(--color-text);font-weight:var(--w-strong)}
  .redline-page .rl-fn-cl{border:0;background:none;padding:0;font:inherit;color:var(--accent-ink);text-decoration:underline;
    text-underline-offset:2px;cursor:pointer}
  .redline-page .rl-fn-say{margin-top:4px;padding:8px 10px;border-radius:var(--radius-lg);background:var(--color-neutral-100);
    font-size:var(--t-meta);line-height:1.5;color:var(--color-text);white-space:pre-wrap;overflow-wrap:anywhere}
  .redline-page .rl-fn-note.is-new .rl-fn-say{box-shadow:inset 2px 0 0 var(--accent-solid)}
  .redline-page .rl-fn-acts{display:none;margin-top:4px}
  .redline-page .rl-fn-note:hover > .rl-fn-main > .rl-fn-acts,.redline-page .rl-fn-note:focus-within > .rl-fn-main > .rl-fn-acts{display:block}
  @media (hover:none){ .redline-page .rl-fn-acts{display:block} }
  .redline-page .rl-fn-acts .rl-np-acts{margin:0}
  .redline-page .rl-fn-empty{padding:14px 2px;font-size:var(--t-meta);color:var(--color-neutral-600)}
  .redline-page .rl-fn-foot{position:relative;display:flex;align-items:flex-end;gap:6px;margin-top:6px;padding:4px 4px 4px 10px;
    border:1px solid var(--btn-edge);border-radius:var(--radius-lg);background:var(--color-surface)}
  .redline-page .rl-fn-foot:focus-within{border-color:var(--accent-ink)}
  .redline-page .rl-fn-foot .rl-fn-in{flex:1;min-width:0;border:0;outline:0;background:none;resize:none;padding:6px 0;
    font:inherit;font-size:var(--t-meta);line-height:1.45;min-height:0;max-height:140px}
  .redline-page .rl-fn-post{flex:none}
  .redline-page .rl-fn-foot .rl-np-tags{position:absolute;left:0;right:0;bottom:calc(100% + 4px);z-index:5}
  `;
  document.head.appendChild(s);
}

if (typeof window !== 'undefined') Object.assign(window, { negoStyleHtml, redlineLayoutCss });
