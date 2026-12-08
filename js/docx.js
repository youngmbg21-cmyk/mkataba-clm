// HaTi — .docx reading. Globals are
// window-attached like every module (see components.js); the module also
// exports for node:test, because the extractor is pure computation and the
// tests must run it on real fixture bytes, not a paraphrase of it.
//
// A .docx is a ZIP archive whose word/document.xml carries the wording as
// WordprocessingML. HaTi reads exactly that part with no library: the ZIP
// central directory locates the entry, the platform's own DecompressionStream
// inflates it (browser and Node both ship it), and a small XML walk projects
// the text. Legacy .doc (OLE2) stays refused — there is no XML inside to read.

/* ---- recognising a Word document ----
   Moved here when the Word round trip was removed. Knowing that an upload
   arrived as a .docx is INTAKE — it decides how the document is read and
   rendered — and has nothing to do with sending one out to be marked up. */
const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const isWordDoc = c => !!(c && c.source==='upload' && c.upload && (c.upload.docKind==='docx'
  || /wordprocessingml/.test(c.upload.mime||'') || /\.docx$/i.test(c.upload.fileName||'')));

/* ---- ZIP central directory ----
   The directory at the END of the archive is the truth about what the archive
   contains; local headers are only followed to find each entry's bytes. This
   avoids every streaming-format trap (data descriptors, entries written then
   superseded) that byte-scanning from the front walks into. */
function zipEntries(bytes){
  const len=bytes.length;
  if(len<22) throw new Error('not a ZIP archive');
  // End-of-central-directory: scan back over a possible trailing comment (≤64KB)
  let eocd=-1;
  for(let i=len-22, stop=Math.max(0,len-22-65536); i>=stop; i--){
    if(bytes[i]===0x50&&bytes[i+1]===0x4B&&bytes[i+2]===0x05&&bytes[i+3]===0x06){ eocd=i; break; }
  }
  if(eocd<0) throw new Error('not a ZIP archive');
  const dv=new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count=dv.getUint16(eocd+10,true);
  let off=dv.getUint32(eocd+16,true);
  const out=[];
  for(let n=0;n<count;n++){
    if(off+46>len || dv.getUint32(off,true)!==0x02014b50) break;
    const method=dv.getUint16(off+10,true);
    const compLen=dv.getUint32(off+20,true);
    const rawLen=dv.getUint32(off+24,true);
    const nameLen=dv.getUint16(off+28,true);
    const extraLen=dv.getUint16(off+30,true);
    const cmtLen=dv.getUint16(off+32,true);
    const lho=dv.getUint32(off+42,true);
    let name=''; for(let i=0;i<nameLen;i++) name+=String.fromCharCode(bytes[off+46+i]);
    out.push({ name, method, compLen, rawLen, lho });
    off+=46+nameLen+extraLen+cmtLen;
  }
  return out;
}
function zipEntryBytes(bytes, e){
  const dv=new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if(e.lho+30>bytes.length || dv.getUint32(e.lho,true)!==0x04034b50)
    throw new Error('ZIP entry is damaged');
  // the LOCAL name/extra lengths govern where the data starts — they can
  // differ from the central directory's copy (extra fields often do)
  const nameLen=dv.getUint16(e.lho+26,true), extraLen=dv.getUint16(e.lho+28,true);
  const start=e.lho+30+nameLen+extraLen;
  if(start+e.compLen>bytes.length) throw new Error('ZIP entry is damaged');
  return bytes.subarray(start, start+e.compLen);
}
async function inflateRawBytes(comp){
  const ds=new DecompressionStream('deflate-raw');
  const buf=await new Response(new Blob([comp]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}

/* ---- WordprocessingML → structured plain text ----
   The line unit is the paragraph (w:p), matching htmlToStructuredText's
   output shape so versions, diffs and the Copilot pipeline see the same kind of
   text whether a document arrived as a PDF, pasted HTML or a Word file.

   Tracked changes: deleted wording lives in w:delText, insertions are
   ordinary runs inside w:ins. Dropping w:delText and keeping the rest reads
   the document AS IF every tracked change were accepted — which is the only
   defensible reading: resurrecting text an editor struck out would put
   withdrawn wording back into the record. The counts are returned so the
   caller can say on the record that markup was found and resolved that way. */
function decodeXmlEntities(s){
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-z]+);/g,(m,e)=>{
    if(e[0]==='#') return String.fromCodePoint(parseInt(e[1]==='x'||e[1]==='X'?e.slice(2):e.slice(1), e[1]==='x'||e[1]==='X'?16:10)||0x20);
    return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e]??m;
  });
}
/* ---- THE PAPER'S OWN LINES ARE NOT WORDING (4 Oct 2026, f492) ----
   Our own Word file carries the paper around the agreement — the ruled line
   per party at its foot, the template-and-law line under its title, the head
   made from the record where a document has none of its own — in paragraphs
   wearing a style of HaTi's own (see docxRunsFromHtml). They are there to be
   SEEN in Word and not read as the agreement, exactly as the seal takes the
   signature block off before it hashes: read as wording, the signature lines
   came back as part of the last clause and the head as two new clauses, and
   a file sent back untouched filed changes nobody made. BOTH readers ask this
   one question of every top-level paragraph. Only our own style is read
   this way — a paragraph in any style another file uses is wording, always.
   Matched on the style's ID without regard to case: Word re-derives an ID
   from the style's NAME when it saves, and the names are written so that it
   derives this one. */
const DOCX_PAPER_STYLE = /^hatipaper/i;
function docxIsPaperPara(pXml){
  const pr = /^<w:p\b[^>]*>\s*<w:pPr\b[^>]*>([\s\S]*?)<\/w:pPr>/.exec(String(pXml || ''));
  const st = pr && (/<w:pStyle\b[^>]*w:val="([^"]*)"/.exec(pr[1]) || [])[1];
  return !!(st && DOCX_PAPER_STYLE.test(st));
}
/* The body with those paragraphs taken out, so nothing measured off the whole
   body afterwards (the indent ladder, "is there a Title") sees them either. */
function docxDropPaper(body){
  let out = String(body || '');
  for (const b of docxTopBlocks(out)) if (b.kind === 'w:p' && docxIsPaperPara(b.xml)) out = out.replace(b.xml, '');
  return out;
}
function docxXmlToText(xml){
  const tracked={ ins:(xml.match(/<w:ins[ >]/g)||[]).length,
                  del:(xml.match(/<w:del[ >]/g)||[]).length };
  let body=xml.replace(/^[\s\S]*?<w:body[^>]*>/,'').replace(/<\/w:body>[\s\S]*$/,'');
  body=body
    .replace(/<w:delText[^>]*>[\s\S]*?<\/w:delText>/g,'')    // struck-out wording is not content
    .replace(/<w:instrText[^>]*>[\s\S]*?<\/w:instrText>/g,''); // field codes (TOC, page refs) are plumbing
  body=docxDropPaper(body);                                  // our paper's own lines are not wording
  /* ---- ONE READING OF A TABLE, ON BOTH READERS ----
     This split the body on `</w:p>` and a table CELL is a w:p, so a row came
     out as one line per cell while the structured reader beside it joins a
     row's cells with a tab. Two readings of one document is the defect class
     this codebase names by name, and it was not cosmetic: the Word round trip
     compares the returned text against the stored body's own projection, so a
     rate card that nobody had touched read as changed — filing a phantom
     change on its clause AND one "new clause" per cell, and accepting those
     destroyed the table. A ROW IS A LINE AND ITS CELLS ARE SEPARATED BY TABS,
     here as there, so an untouched table compares equal by construction.

     The blocks are COUNTED rather than matched, for the same reason
     docxTopBlocks exists: a text box nests a whole w:p inside the paragraph
     that carries it, and splitting on the close tag cut the outer paragraph
     in two. */
  const runText = frag => {
    let t = '';
    String(frag).replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:(?:br|cr)\s*\/>/g,(m,txt)=>{
      if(txt!=null) t+=decodeXmlEntities(txt);
      else if(m.indexOf('w:tab')>=0) t+='\t';
      else t+='\n';
      return '';
    });
    return t;
  };
  const lines=[];
  for(const b of docxTopBlocks(body)){
    if(b.kind === 'w:tbl'){
      for(const tr of (b.xml.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) || [])){
        const cells = tr.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) || [];
        if(!cells.length) continue;
        lines.push(cells.map(tc =>
          (tc.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) || [tc]).map(runText).join(' ').trim()).join('\t'));
      }
      continue;
    }
    lines.push(runText(b.xml));
  }
  const text=lines.join('\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  return { text, tracked };
}

/* Read the wording out of .docx bytes. Throws with a human-readable reason on
   anything that is not a readable Word document — the callers surface the
   message verbatim, so it must say what the person can do about it. */
async function docxExtract(bytes){
  let entries;
  try{ entries=zipEntries(bytes); }
  catch(e){ throw new Error('this is not a readable .docx file — re-save it from Word and try again'); }
  const doc=entries.find(e=>e.name==='word/document.xml')
        || entries.find(e=>/^word\/document[^\/]*\.xml$/.test(e.name));
  if(!doc) throw new Error('no document found inside this file — it is not a Word .docx');
  if(doc.rawLen===0xFFFFFFFF || doc.rawLen>30*1024*1024)
    throw new Error('the document inside this file is too large to read safely');
  let raw;
  if(doc.method===0) raw=zipEntryBytes(bytes,doc);
  else if(doc.method===8) raw=await inflateRawBytes(zipEntryBytes(bytes,doc));
  else throw new Error('this .docx uses a compression HaTi cannot read — re-save it from Word');
  const out=docxXmlToText(new TextDecoder().decode(raw));
  if(!out.text) throw new Error('no readable text found in this Word document');
  return out;
}

/* ============================================================
   J-3.1 — READ THE STRUCTURE INSTEAD OF GUESSING IT (owner-asked 29 Aug 2026)
   ============================================================
   *"When you upload received contract, it should be uploaded in the same exact
   structure as the original. Currently the contract loses structure and it
   becomes hard to follow."*

   THE READER ABOVE IS A TEXT SCRAPER. It opens one file inside the zip and
   keeps the words; the paragraph styles, the numbering definition, the list
   levels, the tables and the emphasis are all discarded at that moment. The
   screen then GUESSES the structure back out of the wording — a short line in
   capitals is a heading, a line opening "3.2 " is a clause — which is a
   reasonable guess about paper that follows those conventions and wrong about
   paper that does not.

   AND THE WORST OF IT IS THE NUMBERING. Where Word numbers automatically —
   which is how most professionally drafted contracts are written — THE NUMBERS
   ARE NOT IN THE TEXT AT ALL. Word generates them from a definition in another
   file. So an automatically numbered agreement arrived with no clause numbers
   whatsoever, and nothing downstream could put them back because they were
   never there to read.

   IT COSTS MORE THAN READABILITY, which is why this is worth the work: HaTi
   decides what a CLAUSE is from the document's own headings, so an upload that
   lost its headings falls back to one clause per paragraph — and with that,
   renaming a clause heading refuses outright, the front-matter region is not
   offered, the playbook's clause-kind matcher types every clause as unknown,
   and "subject to clause 9" cannot be followed because clause 9 has no number.

   WHAT IS DELIBERATELY NOT CARRIED (D-1, D-2): fonts, page size, margins,
   headers, footers and images. Those belong to a printed page. This carries
   the DOCUMENT STRUCTURE — the same headings at the same levels, the same
   numbers, the same nesting — which is what makes a contract followable and
   citable.

   THE ALLOW-LIST IS NOT WIDENED BY ONE TAG. What a person may not write, a
   file may not smuggle in: everything below is already permitted by
   js/richdoc.js, and the output goes through sanitizeRich on the way to the
   record like any other body.

   ---- NUMBERING IS RESOLVED, NEVER INVENTED (D-4) ----
   Where the definition cannot be read for a given document the paragraph draws
   with NO number and the file strip says the document uses automatic numbering
   HaTi could not read. A GUESSED CLAUSE NUMBER IS A WRONG CITATION, which is
   worse than a missing one and would be repeated in every redline made
   against it.
   ============================================================ */

/* The three parts this reader opens, and the size each is trusted to. The
   guard the old reader applied to document.xml alone now applies to every one
   of them — a numbering definition is attacker-controlled input exactly as the
   document is. */
const DOCX_PARTS = { 'word/document.xml': 30, 'word/numbering.xml': 8, 'word/styles.xml': 8 };

async function docxReadParts(bytes, entries, docName){
  const out = {};
  /* THE MAIN PART IS NOT ALWAYS CALLED document.xml. Word writes
     word/document2.xml often enough that the scraper has always had a fallback
     for it, and reading only the canonical name here would REFUSE a file the
     old reader read. The caller passes the entry it actually found. */
  const names = Object.keys(DOCX_PARTS);
  if(docName && !names.includes(docName)) names.push(docName);
  for(const name of names){
    const e = entries.find(x => x.name === name);
    if(!e) continue;
    const capMb = DOCX_PARTS[name] != null ? DOCX_PARTS[name] : DOCX_PARTS['word/document.xml'];
    if(e.rawLen === 0xFFFFFFFF || e.rawLen > capMb * 1024 * 1024) continue;
    try{
      let raw;
      if(e.method === 0) raw = zipEntryBytes(bytes, e);
      else if(e.method === 8) raw = await inflateRawBytes(zipEntryBytes(bytes, e));
      else continue;
      out[name] = new TextDecoder().decode(raw);
    }catch(_){ globalThis.hatiQuiet?.('docx:docxReadParts', _); /* a damaged part reads as absent — it must never take an
                  import down, and the document itself is guarded above */ }
  }
  return out;
}

/* ---- TOP-LEVEL BLOCKS, COUNTED RATHER THAN MATCHED ----
   The body is a sequence of paragraphs and tables, and BOTH NEST: a Word text
   box puts a whole <w:p> inside a run of the paragraph that carries it, and a
   table cell may hold another table. A non-greedy regex cuts the outer block
   at the INNER close and then skips everything between there and the outer
   one — so the wording after a text box was SILENTLY DELETED from the
   contract, and a nested table broke its outer table apart. Losing a
   customer's wording is the worst thing this reader can do, so the nesting is
   counted rather than matched.

   A self-closing <w:p/> is a real (empty) paragraph and is emitted as one. */
function docxTopBlocks(body){
  const out = [];
  const re = /<(w:p|w:tbl)\b([^>]*)>|<\/(w:p|w:tbl)>/g;
  let m, dP = 0, dT = 0, start = -1, kind = '';
  while((m = re.exec(body))){
    const open = m[1], close = m[3], attrs = m[2] || '';
    if(open){
      if(/\/$/.test(attrs)){ if(!dP && !dT) out.push({ kind: open, xml: m[0] }); continue; }
      if(!dP && !dT){ start = m.index; kind = open; }
      if(open === 'w:p') dP++; else dT++;
    } else {
      if(close === 'w:p') dP = Math.max(0, dP - 1); else dT = Math.max(0, dT - 1);
      if(!dP && !dT && start >= 0){ out.push({ kind, xml: body.slice(start, m.index + m[0].length) }); start = -1; }
    }
  }
  return out;
}

/* ---- WHICH STYLES CARRY THE NUMBERING ----
   Read beside docxHeadingStyles and for the same reason: a contract drafted
   from a firm's own template states its numbering ONCE, in the style, and
   writes nothing on each paragraph. */
/* ---- A STYLE INHERITS FROM THE STYLE IT IS BASED ON (Young reported it 23
   Sep 2026, off a Maersk agreement) ----
   *"Image 1 is what hati pulled from the contract but the contract itself in
   image 2 shows the clauses to be not what hati transcribed."* 3.1 and 3.2
   arrived with no number, 3.3 as "3.1", 3.4 as "3.2", 3.4.1 with none.
   ONE OF TWO CAUSES, BOTH COMMON IN A LARGE COMPANY'S TEMPLATE, and both
   reproduced exactly: a paragraph style that carries NO numbering of its own
   but is `w:basedOn` a style that does (this section), and a list that points
   at another list through a list style (docxNumbering, below). Word follows
   both; this reader followed neither, so those paragraphs were never counted
   and every paragraph after them took the count from where it had stopped.
   THE CHAIN IS READ ONCE, per style, nearest first: numId and ilvl are two
   properties and inherit separately; a numId of 0 anywhere on the way up is
   Word saying "no numbering" and ends the walk. Bounded, because a file can
   name a loop. */
const DOCX_STYLE_HOPS = 20;
function docxStyleTable(xml){
  const out = {};
  if(!xml) return out;
  const re = /<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g;
  let m;
  while((m = re.exec(xml))){
    const id = (m[1].match(/w:styleId="([^"]*)"/) || [])[1];
    if(!id) continue;
    const b = m[2] || '';
    const np = (b.match(/<w:numPr\b[^>]*>[\s\S]*?<\/w:numPr>/) || [''])[0];
    const byName = /^heading\s*([1-9])$/i.exec(String(id).replace(/[-_]/g, ' '))
      || /<w:name\b[^>]*w:val="heading\s*([1-9])"/i.exec(b);
    out[id] = {
      type: (m[1].match(/w:type="([^"]*)"/) || [])[1] || 'paragraph',
      numId: np ? (np.match(/<w:numId\b[^>]*w:val="(\d+)"/) || [])[1] : undefined,
      ilvl: np ? (np.match(/<w:ilvl\b[^>]*w:val="(\d+)"/) || [])[1] : undefined,
      outlineLvl: (b.match(/<w:outlineLvl\b[^>]*w:val="(\d+)"/) || [])[1],
      nameLvl: byName ? Number(byName[1]) : null,
      basedOn: (b.match(/<w:basedOn\b[^>]*w:val="([^"]*)"/) || [])[1] || '',
    };
  }
  return out;
}
/* The style and every style it is based on, nearest first. */
function docxStyleChain(table, id){
  const chain = [], seen = new Set();
  let cur = id, hops = 0;
  while(cur && table && table[cur] && !seen.has(cur) && hops++ < DOCX_STYLE_HOPS){
    seen.add(cur); chain.push(cur); cur = table[cur].basedOn;
  }
  return chain;
}
function docxStyleNums(xml){
  const table = docxStyleTable(xml), out = {};
  for(const id of Object.keys(table)){
    if(table[id].type !== 'paragraph') continue;
    let numId, ilvl, from = '';
    for(const s of docxStyleChain(table, id)){
      const st = table[s];
      if(ilvl == null && st.ilvl != null) ilvl = st.ilvl;
      if(st.numId != null){ numId = st.numId; from = s; break; }
    }
    /* `ilvl` stays null where no style on the way up states one: the level is
       then the one the list itself links to this style (docxLevelForStyle),
       which is how Word numbers a heading whose style names only the list. */
    if(numId != null && numId !== '0') out[id] = { numId, ilvl: ilvl != null ? ilvl : null, from };
  }
  return out;
}

/* ---- HOW A NUMBER IS SPELT ----
   Word's own formats. `bullet` and `none` are the two that produce no
   citation: a bullet is a mark rather than a number, and `none` means the
   level is deliberately unnumbered. */
function docxNumFormat(n, fmt){
  const i = Number(n);
  /* A list may legitimately start at 0 (w:start 0), and a level below zero is
     not a number at all. Refusing everything under 1 blanked the first item of
     a zero-based list and left it off by one thereafter, silently. */
  if(!isFinite(i) || i < 0) return '';
  switch(String(fmt || 'decimal')){
    case 'lowerLetter': return docxAlpha(i).toLowerCase();
    case 'upperLetter': return docxAlpha(i);
    case 'lowerRoman':  return docxRoman(i).toLowerCase();
    case 'upperRoman':  return docxRoman(i);
    case 'decimalZero': return (i < 10 ? '0' : '') + i;
    case 'bullet':      return '';
    case 'none':        return '';
    default:            return String(i);
  }
}
/* a, b, … z, aa, bb, cc — WORD'S OWN WRAP, and it is not a base-26 number.
   Past the twenty-sixth item Word REPEATS the letter rather than counting on
   in columns, so item 27 is `aa` and item 28 is `bb` (a spreadsheet column
   would say `ab`). The difference only shows on a list longer than the
   alphabet, which a schedule of sub-paragraphs reaches, and a wrong letter is
   a wrong citation. */
function docxAlpha(i){
  if(!(i > 0)) return '';
  const r = (i - 1) % 26, reps = Math.floor((i - 1) / 26) + 1;
  return String.fromCharCode(65 + r).repeat(reps);
}
function docxRoman(i){
  if(i > 3999) return String(i);
  const T = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
             [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let n = i, s = '';
  for(const [v, r] of T){ while(n >= v){ s += r; n -= v; } }
  return s;
}

/* ---- A BULLET'S OWN MARK, WHICH IS HOW A LEVEL READS ----
   A numbered list says its level in its number — 1., then (a), then (i) — and
   a BULLET list says it in the mark: Word's own three levels are a filled
   round, a hollow round and a filled square, and the file states each one in
   its level's `lvlText`. Hard-coding a single bullet made three nested levels
   arrive byte-identical, so the original's nesting could not be recovered from
   the stored body at all.

   THE MARKS ARE MAPPED INTO THE ONES THIS PRODUCT ALREADY READS. Word writes
   its bullets as private-use characters in the Symbol and Wingdings fonts
   (U+F0B7, U+F0A7 …) which have no meaning outside those fonts and draw as
   tofu anywhere else; and its second level is the LETTER `o` in Courier, which
   reads as a word rather than a mark. Each is mapped to the character it is
   drawn as — and every one of them is in DOC_BULLET, so the marker still lands
   in the hanging indent's gutter rather than in the wording.

   WHAT THIS DOES NOT DO, said out loud: it carries the level's MARK, not its
   INDENT. This product expresses a sub-paragraph as a marker in a hanging
   indent of one width — `rl-hang`, one text column whatever the marker is —
   so a deeper level is told apart by its mark and not by how far in it sits.
   Real <ul>/<li> nesting is representable by the allow-list and was refused
   here: it would be a SECOND mechanism for the fact the marker already
   carries, and two mechanisms for one fact drift. */
const DOCX_BULLET_MAP = {
  '\uF0B7': '\u2022', '\uF0A7': '\u25AA', '\uF075': '\u25AA', '\uF06C': '\u25CF',
  '\uF0D8': '\u25B8', '\uF04A': '\u25CB', '\uF02D': '\u2013', 'o': '\u25E6',
  '\uF076': '\u25AA', '\uF0FC': '\u2022', '\uF0A8': '\u25AA' };
function docxBulletMark(text){
  const t = String(text == null ? '' : text).trim();
  if(!t) return '\u2022';
  if(DOCX_BULLET_MAP[t]) return DOCX_BULLET_MAP[t];
  /* Anything still in a private-use area is a font's own glyph and means
     nothing here — draw the ordinary bullet rather than a box. */
  if(/[\uE000-\uF8FF]/.test(t)) return '\u2022';
  return t;
}

/* ---- THE NUMBERING DEFINITION ----
   Two hops, and both are in the file: a paragraph names a `numId`, `w:num`
   maps that to an `abstractNumId`, and the abstract definition carries one
   `w:lvl` per level with its format, its start and its lvlText — the template
   a reader actually sees, e.g. "%1.%2" or "(%1)".

   READ WITH REGULAR EXPRESSIONS AND NOT A PARSER, deliberately: this file has
   read WordprocessingML that way since it was written, the shapes are shallow
   and well-known, and adding an XML parser to the browser bundle for three
   attributes is a dependency nobody needs. */
function docxNumbering(xml, stylesXml){
  const out = { abs: {}, num: {}, alias: {} };
  if(!xml) return out;
  /* numId → abstractNumId, plus any per-instance level override. */
  const numRe = /<w:num\b[^>]*w:numId="(\d+)"[^>]*>([\s\S]*?)<\/w:num>/g;
  let m;
  while((m = numRe.exec(xml))){
    const body = m[2] || '';
    const a = (body.match(/<w:abstractNumId\b[^>]*w:val="(\d+)"/) || [])[1];
    if(a != null) out.num[m[1]] = { abs: a, over: docxLevels(body), start: docxStartOverrides(body) };
  }
  /* ---- A LIST CAN BE ANOTHER LIST (23 Sep 2026, the Maersk report) ----
     An abstract definition carrying `w:numStyleLink` has NO levels of its own:
     it says "number me exactly as the list style X does", and the definition
     that really holds the levels carries `w:styleLink` X. Word follows the
     link, so paragraphs on either numId share ONE sequence. Read without it,
     the linked paragraphs resolved to nothing and were never counted, and
     every number after them was wrong — which is the only way a document can
     print "3.1" where it says 3.3. The link is also stated in styles.xml (a
     numbering-type style whose numPr names the real list), which is read
     where numbering.xml does not say it itself. */
  const styleLink = {}, numStyleLink = {};
  const absRe = /<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g;
  while((m = absRe.exec(xml))){
    const body = m[2] || '';
    out.abs[m[1]] = docxLevels(body);
    const sl = (body.match(/<w:styleLink\b[^>]*w:val="([^"]*)"/) || [])[1];
    const nsl = (body.match(/<w:numStyleLink\b[^>]*w:val="([^"]*)"/) || [])[1];
    if(sl && styleLink[sl] == null) styleLink[sl] = m[1];
    if(nsl) numStyleLink[m[1]] = nsl;
  }
  const table = stylesXml ? docxStyleTable(stylesXml) : {};
  for(const a of Object.keys(numStyleLink)){
    const name = numStyleLink[a];
    let target = styleLink[name];
    if(target == null && table[name] && table[name].numId != null){
      const inst = out.num[String(table[name].numId)];
      if(inst) target = inst.abs;
    }
    if(target != null && String(target) !== String(a)) out.alias[a] = String(target);
  }
  return out;
}
/* The abstract definition that really holds the levels, through any list-style
   link. Bounded: a file can name a loop. */
function docxAbsOf(numbering, abs){
  let a = String(abs), hops = 0;
  while(numbering && numbering.alias && numbering.alias[a] != null && hops++ < 8) a = String(numbering.alias[a]);
  return a;
}
/* ---- WHICH LEVEL A STYLE IS ----
   A heading style regularly names only the list (`w:numId`) and not the level:
   the LIST says which level belongs to which style, with a `w:pStyle` inside
   the `w:lvl`. Read without it every such paragraph counted at level 0 — "4"
   where the document says 3.1. Asked of the paragraph's whole style chain,
   nearest first; null where the list links no level to any of them. */
function docxLevelForStyle(numbering, numId, chain){
  const inst = numbering && numbering.num[String(numId)];
  if(!inst || !chain || !chain.length) return null;
  const levels = numbering.abs[docxAbsOf(numbering, inst.abs)] || {};
  for(const s of chain) for(const k of Object.keys(levels)) if(levels[k].pStyle === s) return k;
  return null;
}
/* ---- HOW WORD SAYS "RESTART THIS LIST" ----
   A <w:lvlOverride> may carry ONLY a <w:startOverride>, with no nested
   <w:lvl> at all — and that is the shape Word actually writes when a second
   list restarts at 1. Reading only the nested <w:lvl> meant the override was
   ignored and the second list CONTINUED the first one's numbers, so every
   citation in it was wrong. That is exactly what D-4 forbids. */
function docxStartOverrides(xml){
  const out = {};
  const re = /<w:lvlOverride\b[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvlOverride>|<w:lvlOverride\b[^>]*w:ilvl="(\d+)"[^>]*\/>/g;
  let m;
  while((m = re.exec(xml))){
    const il = m[1] != null ? m[1] : m[3];
    const s = (String(m[2] || '').match(/<w:startOverride\b[^>]*w:val="(-?\d+)"/) || [])[1];
    if(s != null) out[il] = Number(s);
  }
  return out;
}
function docxLevels(xml){
  const lv = {};
  const re = /<w:lvl\b[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvl>/g;
  let m;
  while((m = re.exec(xml))){
    const b = m[2] || '';
    lv[m[1]] = {
      fmt:   (b.match(/<w:numFmt\b[^>]*w:val="([^"]*)"/) || [])[1] || 'decimal',
      text:  decodeXmlEntities((b.match(/<w:lvlText\b[^>]*w:val="([^"]*)"/) || [])[1] || ''),
      start: Number((b.match(/<w:start\b[^>]*w:val="(-?\d+)"/) || [])[1] || 1),
      restart: (b.match(/<w:lvlRestart\b[^>]*w:val="(-?\d+)"/) || [])[1],
      /* the paragraph style this level is linked to — see docxLevelForStyle */
      pStyle: (b.match(/<w:pStyle\b[^>]*w:val="([^"]*)"/) || [])[1] || '',
    };
  }
  return lv;
}

/* ---- RESOLVING A NUMBER IS A WALK, NOT A LOOKUP ----
   The number a reader sees comes from the list's definition, the paragraph's
   level, and HOW MANY PARAGRAPHS AT THAT LEVEL HAVE GONE BEFORE — including
   restarts, which is why this has to be a single pass over the document in
   order and cannot be answered for one paragraph on its own.

   Counters are kept per ABSTRACT list, because two numIds pointing at one
   abstract definition continue the same sequence — which is exactly how Word
   writes a list that is interrupted and resumed. */
function docxNumberWalker(numbering){
  const counts = {};                       // abs (or numId, when overridden) → { level → n }
  /* `next.failKey` names the SEQUENCE a paragraph belonged to when its level
     could not be read — a list HaTi cannot count all the way through, whose
     later numbers could therefore be wrong (see the safety net in
     docxXmlToRich). A numId with no definition at all is not such a list:
     Word draws no number for it either. */
  const next = function(numId, ilvl){
    next.failKey = null;
    const inst = numbering.num[String(numId)];
    if(!inst) return null;                 // a numId with no definition: no number
    /* THROUGH ANY LIST-STYLE LINK (docxNumbering): the levels and the count
       both belong to the definition that really holds them. */
    const abs = docxAbsOf(numbering, inst.abs);
    const lvAt = numbering.abs[abs] || {};
    const lv = (inst.over && inst.over[String(ilvl)]) || lvAt[String(ilvl)];
    if(!lv){
      next.failKey = Object.keys(inst.start || {}).length ? ('n' + numId) : ('a' + abs);
      return null;
    }
    /* ---- WHICH SEQUENCE THIS PARAGRAPH BELONGS TO ----
       Per ABSTRACT list by default, because two numIds pointing at one
       definition are how Word writes a list that is interrupted and resumed —
       counting per numId there would restart it and every number after would
       be wrong. But a numId carrying a startOverride is Word saying THIS
       INSTANCE RESTARTS, so that one gets a sequence of its own. Both shapes
       are real and they mean opposite things; the override is what tells them
       apart. */
    const ov = inst.start || {};
    const key = Object.keys(ov).length ? ('n' + numId) : ('a' + abs);
    const c = counts[key] || (counts[key] = {});
    const L = Number(ilvl);
    const startAt = ov[String(ilvl)] != null ? ov[String(ilvl)] : lv.start;
    c[L] = (c[L] == null) ? startAt : c[L] + 1;
    /* A DEEPER LEVEL RESTARTS when a shallower one moves on — Word's default,
       and `lvlRestart:0` is how a document says "do not". */
    for(const k of Object.keys(c)){
      const n = Number(k);
      if(n <= L) continue;
      const deeper = (inst.over && inst.over[k]) || (numbering.abs[abs] || {})[k];
      if(deeper && String(deeper.restart) === '0') continue;
      delete c[k];
    }
    if(lv.fmt === 'bullet' || lv.fmt === 'none') return { text: '', bullet: lv.fmt === 'bullet', mark: docxBulletMark(lv.text), level: L };
    /* %1..%9 are the counters at levels 0..8 — that is how "7.1.4" is written
       down: lvlText "%1.%2.%3" at ilvl 2. A placeholder for a level that has
       not started yet reads as its own start value, which is what Word draws. */
    let text = lv.text || '%' + (L + 1);
    text = text.replace(/%([1-9])/g, (mm, d) => {
      const idx = Number(d) - 1;
      const at = c[idx];
      const def = (inst.over && inst.over[String(idx)]) || (numbering.abs[abs] || {})[String(idx)];
      if(at != null) return docxNumFormat(at, (def || {}).fmt);
      if(!def) return '';
      return docxNumFormat(ov[String(idx)] != null ? ov[String(idx)] : def.start, def.fmt);
    });
    return { text: text.trim(), bullet: false, level: L, key };
  };
  return next;
}

/* ---- WHICH STYLES ARE HEADINGS ----
   Word names them "Heading1".."Heading9" by convention, and a document may
   also mark any style with an outlineLvl. Both are read, because a contract
   drafted from a firm's own template regularly uses a style called something
   else entirely with the outline level set. */
/* ---- DOES A HEADING-STYLED PARAGRAPH READ AS WORDING? ----
   Three signs, each one a fact about the paragraph and none a guess at what
   it is about:
   1. A RUN-IN TITLE: the paragraph opens in bold and carries ordinary
      (not bold) words after it — the drafter's own "Title. Wording…" shape.
   2. IT ENDS LIKE A SENTENCE OR A LIST ITEM (. ; : , or "; and" / "; or")
      and has at least DOCX_HEAD_PUNCT_MIN words — a title does not end in punctuation, and
      "1. Definitions." stays a heading because it is too short to be wording.
   3. IT IS LONGER THAN DOCX_HEAD_MAX_WORDS — no title runs that long.
   A short, unpunctuated heading ("TERM AND TERMINATION", "Testing phase")
   is left a heading, which is what every other file already relied on. */
const DOCX_HEAD_MAX_WORDS = 20;
const DOCX_HEAD_PUNCT_MIN = 4;
function docxStyledIsWording(html, text){
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if(!t) return false;
  const words = t.split(' ').length;
  if(words > DOCX_HEAD_MAX_WORDS) return true;
  if(words >= DOCX_HEAD_PUNCT_MIN && /(?:[.;:,]|[;,]\s+(?:and|or))$/i.test(t)) return true;
  const h = String(html || '').trim();
  const lead = /^(?:<(?:strong|b)>[\s\S]*?<\/(?:strong|b)>\s*)+/.exec(h);
  if(lead){
    const rest = h.slice(lead[0].length).replace(/<[^>]+>/g, '').trim();
    if(/[A-Za-z]{2,}/.test(rest) && rest.split(/\s+/).length >= 3) return true;
  }
  return false;
}

function docxHeadingStyles(xml){
  const table = docxStyleTable(xml), out = {};
  /* ---- A STYLE BASED ON A HEADING IS A HEADING, AND LEVEL 9 IS BODY TEXT
     (23 Sep 2026) ----
     Read through the `w:basedOn` chain, nearest statement first, exactly as
     Word resolves it: a firm's "Clause Level 2" based on Heading 2 is a level-2
     heading though it names no level itself. And `w:outlineLvl` 9 is Word's
     own value for BODY TEXT — it was read as a fourth-level heading, so a
     style that switched its heading-ness OFF became a heading. The style's own
     name still counts where no outline level is stated anywhere on the way. */
  for(const id of Object.keys(table)){
    if(table[id].type !== 'paragraph') continue;
    /* The NEAREST style that says anything decides: its outline level where
       it states one, else its own heading name — so a "Heading 2" based on
       "Heading 1" stays level 2, and a style based on "Heading 2" is level 2. */
    let lvl = 0;
    for(const s of docxStyleChain(table, id)){
      const st = table[s];
      if(st.outlineLvl != null){ const ol = Number(st.outlineLvl); lvl = ol <= 8 ? Math.min(4, ol + 1) : 0; break; }
      if(st.nameLvl != null){ lvl = Math.min(4, st.nameLvl); break; }
    }
    if(lvl) out[id] = lvl;
  }
  return out;
}

/* ---- ONE PARAGRAPH'S RUNS, WITH THE EMPHASIS KEPT (J-3.2) ----
   The same reading the scraper does, plus bold/italic/underline. It returns
   HTML and the PLAIN text side by side, because the plain text has to stay the
   contract every other feature in the product reads. */
/* ---- A FILL-IN FIELD IS A BLANK, AND ONLY THE FILE KNOWS (item 9's third
   shape, Young ruled 20 Sep 2026) ----
   A Word contract drafted to be completed carries its gaps as FIELDS — the
   grey shaded boxes — not as brackets or ruled lines. MEASURED before a line
   moved: both readers keep the field's RESULT text and drop everything that
   says it is a field, so `Enter buyer name` and `Click or tap here to enter
   text.` arrived as ordinary wording. Nothing downstream could tell a gap from
   a sentence, and the blanks reader found none.

   THE TEXT DOES NOT MOVE BY A CHARACTER. Only `html` is wrapped; `text` is
   built from the same runs and is untouched, so the plain reader and this one
   still project the same string — the wall f257 states and the one the Word
   round trip rests on (two readings of one document filed a phantom change on
   every table cell once).

   IT CARRIES NO VALUE OF ITS OWN: the span's own text IS the prompt, exactly
   as RICH_TOC_TAIL_CLASS carries a contents row's page number. So no attribute
   is admitted to the record and nothing open-ended is stored.

   ONLY AN UNANSWERED FIELD IS A BLANK, and Word says which: a content control
   states `w:showingPlcHdr` while it shows its placeholder, and a FORMTEXT
   whose result is empty or still its own default has not been filled in. A
   field somebody ANSWERED is their wording and is left exactly as it was —
   which is why this needs no guess and no model. */
const DOCX_WFIELD_CLASS = 'hati-wfield';
/* Word writes an empty form field as its default text, as nothing, or as a run
   of the non-breaking spaces it pads the grey box with. */
const _dxFieldBlank = t => !String(t == null ? '' : t).replace(/[\s\u00a0]+/g, '');
const _dxFold = t => String(t == null ? '' : t).replace(/[\s\u00a0]+/g, ' ').trim().toLowerCase();
/* THE DRAFTER'S OWN NAME FOR THE GAP, folded to exactly the shape richdoc's
   RICH_FIELD_KEY_RE admits — a form field's `w:name`, a content control's
   `w:alias`. Word writes `BuyerName`, `Buyer_Name`, `Registered Address`; all
   three read as `buyer_name` / `registered_address`. Anything that folds to
   nothing, or that will not fit the shape, is simply not carried: the span
   still marks the gap and the prompt still labels it. */
function _dxFieldName(raw){
  const t = String(raw == null ? '' : raw)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64)
    .replace(/_+$/, '');
  return /^[a-z][a-z0-9_]{0,63}$/.test(t) ? t : '';
}

/* Where a content control that is SHOWING ITS PLACEHOLDER keeps its content,
   as character ranges into this paragraph. A control that has been answered is
   not listed, so its wording is never marked.
   A CONTROL NESTED INSIDE ANOTHER IS ITS OWN (the owner's list, 27 Sep 2026):
   a lazy match closed the outer control at the inner one's end tag, so the
   inner box read as the outer one's content. The tags are paired as a stack,
   each control is judged on its own properties, and where two marked ranges
   nest the innermost stands — that is the box somebody fills. */
function docxPlaceholderRanges(para){
  const all = [];
  const tag = /<(\/?)w:sdt(?=[\s>\/])[^>]*?(\/?)>/g;
  const open = [];
  let m;
  while((m = tag.exec(para))){
    if(m[2] === '/') continue;                 // a self-closed control holds nothing
    if(!m[1]){ open.push(m.index); continue; }
    const start = open.pop(); if(start == null) continue;
    const whole = para.slice(start, m.index + m[0].length);
    const pr = (whole.match(/<w:sdtPr\b[\s\S]*?<\/w:sdtPr>/) || [''])[0];
    if(!/<w:showingPlcHdr\b/.test(pr)) continue;
    const a = whole.indexOf('<w:sdtContent');
    const b = whole.lastIndexOf('</w:sdtContent>');
    if(a < 0 || b < 0 || b <= a) continue;
    const alias = (pr.match(/<w:alias\b[^>]*w:val="([^"]*)"/) || [])[1]
      || (pr.match(/<w:tag\b[^>]*w:val="([^"]*)"/) || [])[1] || '';
    all.push([start + a, start + b, _dxFieldName(alias)]);
  }
  const out = all.filter(r => !all.some(o => o !== r && o[0] >= r[0] && o[1] <= r[1]));
  return out.sort((x, y) => x[0] - y[0]);
}

function docxRunsHtml(para, opts){
  const rich = !!(opts && opts.rich);
  let html = '', text = '';
  const esc = t => String(t).replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch]));
  /* The field pass writes into `html` alone and counts what it marked, so a
     caller that wants none of it is byte-identical to what it was. */
  const marks = [];                       // [start, end, name] into `html`, closed in order
  const holes = rich ? docxPlaceholderRanges(para) : [];
  let hole = null, holeAt = -1, holeName = '';  // the control we are inside, where it began, its name
  let fld = null;                         // the FORMTEXT field we are inside
  let fields = 0;
  const openMark = () => { if(holeAt < 0) holeAt = html.length; };
  /* A FORMTEXT is a blank while its result is empty or still the default it
     was drafted with. Anything else is an answer somebody typed, which is
     their wording and is left exactly as it arrived. */
  const closeField = () => {
    if(!fld) return;
    const open = _dxFieldBlank(fld.text) || _dxFold(fld.text) === _dxFold(fld.def);
    if(fld.at >= 0 && open && html.length > fld.at) marks.push([fld.at, html.length, fld.name]);
    fld = null;
  };
  const closeMark = () => {
    if(holeAt < 0) return;
    if(html.length > holeAt) marks.push([holeAt, html.length, holeName]);
    holeAt = -1; holeName = '';
  };
  /* Runs in order; a w:tab is a tab and a w:br is a line break, exactly as the
     scraper reads them, so the text projection cannot drift. */
  const re = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>|<w:tab\s*\/>|<w:(?:br|cr)\s*\/>/g;
  let m;
  while((m = re.exec(para))){
    if(m[1] == null){
      const tab = m[0].indexOf('w:tab') >= 0;
      html += tab ? '\t' : '<br/>';
      text += tab ? '\t' : '\n';
      continue;
    }
    const r = m[1];
    /* THE FIELD PASS RUNS BEFORE THE RUN'S OWN TEXT and writes nothing into
       `text`. A begin/separate/end run carries no wording, so it falls through
       the empty-run guard below exactly as it always did. A mark always begins
       and ends BETWEEN runs, so the span it becomes can never cross a bold or
       italic wrapper — redlineHangHtml's own rule, holding by construction. */
    if(rich){
      const inHole = holes.find(([a, b]) => m.index >= a && m.index < b);
      if(hole && !inHole){ closeMark(); hole = false; }
      else if(inHole && !hole){ hole = true; holeName = inHole[2] || ''; openMark(); }
      const fc = r.match(/<w:fldChar\b[^>]*w:fldCharType="(begin|separate|end)"/);
      if(fc){
        if(fc[1] === 'begin'){
          const ff = (r.match(/<w:ffData\b[\s\S]*?<\/w:ffData>/) || [''])[0];
          const def = (ff.match(/<w:textInput\b[\s\S]*?<w:default\b[^>]*w:val="([^"]*)"/) || [])[1];
          /* A TEXT input only. A checkbox or a dropdown is an answer somebody
             picks in Word, not a gap for wording, and marking one would put a
             box in the panel that no typing could fill. */
          const nm = (ff.match(/<w:name\b[^>]*w:val="([^"]*)"/) || [])[1] || '';
          fld = /<w:textInput\b/.test(ff)
            ? { def: def == null ? '' : def, at: -1, text: '', name: _dxFieldName(nm) } : null;
        } else if(fc[1] === 'separate' && fld){ fld.at = html.length; }
        else if(fc[1] === 'end' && fld){ closeField(); }
      }
    }
    const pr = (r.match(/<w:rPr\b[^>]*>[\s\S]*?<\/w:rPr>/) || [''])[0];
    const on = tag => new RegExp('<w:' + tag + '\\b(?![^>]*w:val="(?:0|false|none)")').test(pr);
    let t = '';
    r.replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:(?:br|cr)\s*\/>/g, (mm, txt) => {
      if(txt != null) t += decodeXmlEntities(txt);
      else if(mm.indexOf('w:tab') >= 0) t += '\t';
      else t += '\n';
      return '';
    });
    if(!t) continue;
    text += t;
    let h = esc(t).replace(/\n/g, '<br/>');
    if(rich){
      if(on('u')) h = '<u>' + h + '</u>';
      if(on('i')) h = '<em>' + h + '</em>';
      if(on('b')) h = '<strong>' + h + '</strong>';
    }
    html += h;
    if(fld && fld.at >= 0) fld.text += t;
  }
  if(rich){
    if(hole) closeMark();
    closeField();
    /* Overlapping marks are dropped rather than nested — a control inside a
       form field is one gap, not two, and two spans over one run of characters
       is a shape neither reader could answer for. Spliced from the END so an
       earlier mark's own indices are still true when it is reached. */
    marks.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const take = [];
    for(const mk of marks) if(!take.length || mk[0] >= take[take.length - 1][1]) take.push(mk);
    fields = take.length;
    for(let i = take.length - 1; i >= 0; i--){
      const [a, b, nm] = take[i];
      if(a < 0 || b > html.length || b <= a) continue;
      html = html.slice(0, a) + '<span class="' + DOCX_WFIELD_CLASS + '"'
           + (nm ? ' data-wfield="' + nm + '"' : '') + '>'
           + html.slice(a, b) + '</span>' + html.slice(b);
    }
  }
  return { html, text, fields };
}

/* ---- WHAT THE FILE SAYS ABOUT A PARAGRAPH'S SHAPE (Young asked 10 Sep 2026)
   ----
   *"The bullet points do not work together with how the sentences or bullets
   points in the contract are designed. They do not speak the same language."*
   and, of an uploaded services agreement, *"it became unappealing to look at.
   HaTi Customers will not stand for this."*

   A Word contract states where each line sits, which lines belong together and
   where a page ends. This reader carried NONE of it, so MEASURED on the file
   Young sent: 80 paragraphs with a real hanging indent arrived flush against
   the margin, 21 of them a whole step in from where the drafter put them; 100
   label/value pairs were set as far apart as ordinary paragraphs; and five page
   breaks vanished.

   WHAT IS CARRIED IS THE FILE'S OWN STATEMENT AND NOTHING ELSE — no fonts, no
   sizes, no colours, no margins. Those belong to a printed page and this
   product sets its own paper (see the writer's own list, which is unchanged). */

/* THE STEP IS THE FILE'S OWN, NEVER A NUMBER TYPED HERE. Word measures in
   twentieths of a point and a drafter's own ladder can be 680, 720 or 567 (one
   centimetre) — so the unit is read off the document: the commonest positive
   hanging indent, which is the width of its own gutter. Falling back to the
   commonest positive left indent covers a file that indents without hanging.
   Nothing on file, no step, and every level reads 0 — which is exactly what
   this reader did before. */
function docxIndentStep(body){
  const tally = h => {
    const c = {};
    let m; const re = new RegExp('<w:ind\\b[^>]*w:' + h + '="(\\d+)"', 'g');
    while((m = re.exec(body))){ const n = Number(m[1]); if(n > 0) c[n] = (c[n] || 0) + 1; }
    const keys = Object.keys(c);
    if(!keys.length) return 0;
    keys.sort((a, b) => (c[b] - c[a]) || (Number(a) - Number(b)));
    return Number(keys[0]);
  };
  return tally('hanging') || tally('left') || 0;
}

/* HOW FAR IN THIS LINE SITS, in the file's own steps. `left` is where the
   WORDING starts and `hanging` is how far the marker is pulled back out of it,
   so `left - hanging` is where the line begins — which is what a reader sees
   and what HaTi's own gutter draws. Bounded at 3: past that a contract is
   unreadable on a phone and the deepest limb anybody drafts is (i) under (a)
   under 2.1. */
const DOCX_LEVEL_MAX = 3;
function docxIndentLevel(pr, step){
  if(!step) return 0;
  const ind = (String(pr || '').match(/<w:ind\b[^>]*?\/?>/) || [''])[0];
  if(!ind) return 0;
  const num = k => { const m = ind.match(new RegExp('w:' + k + '="(-?\\d+)"')); return m ? Number(m[1]) : 0; };
  const at = num('left') - num('hanging');
  if(!(at > 0)) return 0;
  return Math.max(0, Math.min(DOCX_LEVEL_MAX, Math.round(at / step)));
}

/* A CONTENTS ROW IS THE FILE SAYING SO, not a guess from the words. Word writes
   a RIGHT tab stop when a line has a left entry and a right-hand number, and it
   is the only paragraph property that means that. The entry and the number are
   one text node either side of the last tab, so the tail needs an element of
   its own to sit at the right wall.

   IT REFUSES RATHER THAN GUESSING. The tail must be short, unbroken and the
   last thing in the paragraph's own markup — otherwise the split would fall
   inside a bold run or wrap half a sentence, and an un-split row reads as an
   ordinary line where broken markup does not. */
const DOCX_TOC_TAIL = /^[^\s]{1,8}$/;
function docxTocTail(html, text){
  const at = String(text || '').lastIndexOf('\t');
  if(at < 0) return null;
  const tail = String(text).slice(at + 1);
  if(!DOCX_TOC_TAIL.test(tail)) return null;
  const esc = t => String(t).replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch]));
  const want = esc(tail);
  const h = String(html || '');
  if(!h.endsWith(want)) return null;
  return h.slice(0, h.length - want.length) + '<span class="hati-toc-n">' + want + '</span>';
}

/* ---- THE STRUCTURED READER ----
   One pass over the body in document order, because the numbering walk demands
   it. Returns the HTML for the record, the plain text for everything else, and
   an honest report of what could not be read. */
function docxXmlToRich(xml, parts){
  const stylesXml = parts && parts['word/styles.xml'];
  const numbering = docxNumbering(parts && parts['word/numbering.xml'], stylesXml);
  const heads = docxHeadingStyles(stylesXml);
  const styleNums = docxStyleNums(stylesXml);
  const styleTable = docxStyleTable(stylesXml);
  const nextNum = docxNumberWalker(numbering);
  /* ---- THE SAFETY NET: A LIST HaTi CANNOT COUNT ALL THE WAY THROUGH LOSES
     ITS NUMBERS (23 Sep 2026) ----
     D-4 says a number that cannot be read is left off rather than guessed.
     It was kept for the paragraph that could not be read and broken for every
     paragraph AFTER it in the same list, whose count had skipped one — so a
     reader saw "3.1" printed where the contract says 3.3, which is a guessed
     number by another route and worse than a missing one, because it cites a
     different clause. So every mark is emitted as a PLACEHOLDER and settled at
     the end: where any paragraph of a sequence could not be read, the whole
     sequence draws without numbers and every one of them is counted into the
     file strip's "could not be read". Bullets are marks, not citations, and
     stay. A placeholder is a control character XML 1.0 cannot carry, so no
     wording can ever look like one. */
  const marks = [], broken = new Set();
  const place = (n, sep) => {
    marks.push({ text: n.text + sep, key: n.key || '', counted: !n.bullet });
    return '\u0001' + (marks.length - 1) + '\u0001';
  };
  /* ONE READING OF A PARAGRAPH'S NUMBER, for the body and for a table's cells
     alike: its own numPr first, then the style chain's, then the level the
     list links to its style. */
  const numOf = (pr, style) => {
    let numId = (pr.match(/<w:numId\b[^>]*w:val="(\d+)"/) || [])[1];
    let ilvl = (pr.match(/<w:ilvl\b[^>]*w:val="(\d+)"/) || [])[1];
    if(numId == null && style && styleNums[style]){
      numId = styleNums[style].numId;
      if(ilvl == null && styleNums[style].ilvl != null) ilvl = styleNums[style].ilvl;
    }
    if(numId === '0') numId = undefined;
    if(numId != null && ilvl == null)
      ilvl = docxLevelForStyle(numbering, numId, docxStyleChain(styleTable, style)) || '0';
    return { numId, ilvl: ilvl == null ? '0' : ilvl };
  };
  /* A table cell's paragraphs are counted in the same sequence as the body's,
     because Word counts them there — skipping them shifted every number after
     the table. Their marker is set off by a space: a tab inside a cell would
     read as a column. */
  const cellNum = pp => {
    const pr = (pp.match(/<w:pPr\b[^>]*>[\s\S]*?<\/w:pPr>/) || [''])[0];
    const st = (pr.match(/<w:pStyle\b[^>]*w:val="([^"]*)"/) || [])[1] || '';
    const { numId, ilvl } = numOf(pr, st);
    if(numId == null) return '';
    const n = nextNum(numId, ilvl);
    if(!n){ if(nextNum.failKey) broken.add(nextNum.failKey); report.unnumbered++; return ''; }
    if(n.bullet) return (n.mark || '•') + ' ';
    if(!n.text) return '';
    report.numbered++;
    return place(n, ' ');
  };
  const tracked = { ins: (xml.match(/<w:ins[ >]/g) || []).length,
                    del: (xml.match(/<w:del[ >]/g) || []).length };
  let body = xml.replace(/^[\s\S]*?<w:body[^>]*>/, '').replace(/<\/w:body>[\s\S]*$/, '');
  body = body
    .replace(/<w:delText[^>]*>[\s\S]*?<\/w:delText>/g, '')
    .replace(/<w:instrText[^>]*>[\s\S]*?<\/w:instrText>/g, '');
  /* Our paper's own lines are not wording, here as in the scraper — see
     docxIsPaperPara. Taken out before anything is measured off the body. */
  body = docxDropPaper(body);
  /* ---- WHERE THE DOCUMENT'S OWN TITLE GOES, AND WHY THE LEVELS SHIFT ----
     HaTi's clause model reads a LEADING h1 as the document's title and the
     headings below it as the clauses — which is exactly how a Word contract is
     drafted, a Title paragraph over Heading 1 clauses. Mapped one-for-one
     (Title → p, Heading1 → h1) the title is not a heading at all, so the
     front-matter region is not offered and the reader cannot edit the parties
     or the recitals; mapped Title → h1 with Heading1 also h1, the title
     becomes clause 1.

     So where the file HAS a Title paragraph, the title takes h1 and every
     heading level shifts down one. Where it has none, nothing shifts and a
     Heading 1 is an h1 — which is what a document with no title of its own
     means, and is byte-identical to reading it without this rule. The decision
     is made ONCE, from the file, before a single block is emitted. */
  /* ONLY `Title` IS THE DOCUMENT'S OWN TITLE. Subtitle is a second line under
     it; mapping both to h1 made a Title+Subtitle contract collapse into one
     clause, because the clause model reads the FIRST leading h1 as the title
     and everything after it as clauses. A subtitle takes h2 with the shift, so
     it reads as what it is. */
  const titleStyles = /^title$/i;
  const subtitleStyles = /^subtitle$/i;
  const hasTitle = new RegExp('<w:pStyle\\b[^>]*w:val="Title"', 'i').test(body);
  const shift = hasTitle ? 1 : 0;
  /* `fields` counts the fill-in fields the file states — see DOCX_WFIELD_CLASS.
     It joins the report because docxHasStructure asks it: a Word FORM is
     ordinarily plain paragraphs with grey boxes in them, so without this a
     document made entirely of blanks carries "no structure worth storing",
     stores no body, and the one kind of file this reading exists for never
     reaches it. */
  const report = { headings: 0, numbered: 0, unnumbered: 0, tables: 0, fields: 0, styled: !!Object.keys(heads).length };
  /* Read ONCE, from the whole document, before a block is emitted: a ladder is
     a property of the file rather than of any one paragraph. */
  const step = docxIndentStep(body);
  let guessedTitle = false;
  const out = [], lines = [];
  /* PARAGRAPHS AND TABLES IN ORDER. A table's own paragraphs must not also be
     emitted as loose paragraphs, so the body is walked as a sequence of
     top-level w:p and w:tbl rather than split on one of them. */
  for(const b of docxTopBlocks(body)){
    const blk = b.xml;
    if(b.kind === 'w:tbl'){
      const t = docxTableHtml(blk, report, cellNum);
      if(t){ out.push(t.html); lines.push(...t.lines); }
      continue;
    }
    const pr = (blk.match(/<w:pPr\b[^>]*>[\s\S]*?<\/w:pPr>/) || [''])[0];
    const style = (pr.match(/<w:pStyle\b[^>]*w:val="([^"]*)"/) || [])[1] || '';
    /* ---- NUMBERING MAY LIVE ON THE STYLE, NOT THE PARAGRAPH ----
       A firm's own contract template regularly puts <w:numPr> in the STYLE
       definition and writes nothing on each paragraph, which is how Word
       carries "every Clause Heading is numbered 1., 2., 3.". Reading the
       paragraph alone gave those documents NO numbers at all — and, because
       numId was absent, no honest report either, so the file strip did not
       even say the numbering could not be read. The paragraph's own <w:numPr>
       still wins where it has one — and the style's numbering is read through
       the style it is BASED ON (docxStyleNums), with the level the list links
       to the style where the style names none (docxLevelForStyle).
       numId="0" is OOXML's reserved way of saying THIS PARAGRAPH CARRIES NO
       NUMBERING — Word writes it whenever numbering is removed from a
       paragraph that would otherwise inherit it from its style. It is an
       answer, not a failure, so it must not be counted as one. numOf is the
       one reading, shared with a table's cells. */
    const { numId, ilvl } = numOf(pr, style);
    const runs = docxRunsHtml(blk, { rich: true });
    report.fields += runs.fields || 0;
    /* ---- THE SHAPE THE FILE STATED ---- */
    const shape = [];
    const level = docxIndentLevel(pr, step);
    if(level) shape.push('hati-lv-' + level);
    /* `w:after="0"` is Word's way of writing a label directly above its value —
       a definitions clause, a key-terms block — and without it the pair reads
       as two unrelated lines. */
    if(/<w:spacing\b[^>]*w:after="0"/.test(pr)) shape.push('hati-tight');
    /* The break belongs to the paragraph that CARRIES it, which in a
       professionally set contract is regularly an empty one. */
    if(/<w:br\b[^>]*w:type="page"/.test(blk)) shape.push('hati-pb');
    let mark = '';
    if(numId != null){
      const n = nextNum(numId, ilvl);
      /* The mark is a PLACEHOLDER until the end — see the safety net above. */
      if(n && n.text){ mark = place(n, '\t'); report.numbered++; }
      /* A NUMBER THAT COULD NOT BE RESOLVED IS NOT INVENTED (D-4) — the
         paragraph draws without one and the count is reported, so the file
         strip can say the document numbers automatically and HaTi could not
         read it. */
      else if(!n){ report.unnumbered++; if(nextNum.failKey) broken.add(nextNum.failKey); }
      else if(n.bullet) mark = (n.mark || '\u2022') + '\t';
    }
    const plain = (mark + runs.text);
    const cls = shape.length ? ' class="' + shape.join(' ') + '"' : '';
    if(!plain.trim() && !runs.html){ lines.push(''); out.push('<p' + cls + '><br></p>'); continue; }
    const esc = t => String(t).replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch]));
    const lead = mark ? esc(mark) : '';
    let lvl = heads[style] || (/^heading\s*([1-9])$/i.test(String(style).replace(/[-_]/g, ' '))
      ? Math.min(4, Number(/([1-9])/.exec(style)[1])) : 0);
    const baseLvl = lvl;   /* the file's own level, before the title shift */
    if(lvl) lvl = Math.min(4, lvl + shift);
    else if(titleStyles.test(String(style))) lvl = 1;
    else if(subtitleStyles.test(String(style))) lvl = Math.min(4, 1 + shift);
    /* ---- A DOCUMENT THAT DECLARES NO HEADING STYLE STILL HAS HEADINGS ----
       A great many contracts are typed with their headings in CAPITALS rather
       than styled, and Word records nothing about them. Before this reader
       existed, negoRichFromLines guessed those lines into h1/h2 with
       docLineKind, so the clause model found real clauses. Storing a
       structured body for such a file WITHOUT the guess made it WORSE than
       before: every block a <p>, and the clause model back to one clause per
       paragraph.

       So where the file declares no heading style at all, the guess is kept —
       exactly the reading it replaced, first heading as the title and the rest
       as clauses. Where the file DOES declare headings, its own statement
       wins and nothing is guessed. */
    if(!lvl && !Object.keys(heads).length && typeof docLineKind === 'function'){
      const plainLine = String(runs.text || '').trim();
      if(plainLine && docLineKind(plainLine) === 'heading'){
        lvl = guessedTitle ? 2 : 1;
        guessedTitle = true;
      }
    }
    /* ---- A HEADING STYLE IS NOT ALWAYS A HEADING (Young reported it 22 Sep
       2026, off a Maersk SaaS agreement) ----
       Lawyers' templates regularly number their CLAUSES with Word's own
       "Heading 2" / "Heading 3" styles, because that is how Word numbers
       them, and write the whole clause in that paragraph — a bold run-in
       title and then the wording ("1.1 Non-exclusivity. This Agreement is…").
       Read by style alone, every such clause became a heading: drawn big and
       bold on the paper, and sent to the Plain English route as a title with
       NOTHING under it, which the model is told to leave unread. MEASURED on
       that file: 310 headings, 142 of them longer than 25 words.
       docxStyledIsWording is the one reading; a paragraph it answers yes for
       is a numbered paragraph, keeping ONLY the emphasis its own runs carry.
       The text projection does not move by a character — only the markup. */
    if(lvl && docxStyledIsWording(runs.html, runs.text)){
      if(!shape.some(s => /^hati-lv-/.test(s))){
        /* The file's own outline level, never the title shift: a clause in
           "Heading 2" sits at the margin, "Heading 3" one step in. */
        const step = Math.min(3, Math.max(0, (baseLvl || lvl) - 2));
        if(step) shape.push('hati-lv-' + step);
      }
      report.demoted = (report.demoted || 0) + 1;
      lvl = 0;
    }
    if(lvl){ report.headings++; out.push(`<h${lvl}>${lead}${runs.html}</h${lvl}>`); }
    else {
      /* A right tab stop is the file saying this line has a right-hand column;
         where the tail cannot be split cleanly the row is emitted plain. */
      let inner = lead + runs.html;
      if(/<w:tab\b[^>]*w:val="right"/.test(pr)){
        const split = docxTocTail(inner, mark + runs.text);
        if(split){ inner = split; shape.push('hati-toc'); }
      }
      const c = shape.length ? ' class="' + shape.join(' ') + '"' : '';
      out.push(`<p${c}>${inner}</p>`);
    }
    lines.push(plain);
  }
  /* ---- THE MARKS ARE SETTLED HERE, NOW THAT EVERY SEQUENCE HAS BEEN READ ----
     A sequence with any paragraph HaTi could not read draws with no numbers
     at all, and each number held back joins the file strip's count. */
  let heldBack = 0;
  for(const mk of marks) if(broken.has(mk.key) && mk.counted) heldBack++;
  report.numbered -= heldBack;
  report.unnumbered += heldBack;
  const escM = t => String(t).replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch]));
  const settle = (s, asHtml) => String(s).replace(/\u0001(\d+)\u0001/g, (mm, i) => {
    const mk = marks[Number(i)];
    if(!mk || broken.has(mk.key)) return '';
    return asHtml ? escM(mk.text) : mk.text;
  });
  const text = settle(lines.join('\n'), false).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return { html: settle(out.join(''), true), text, tracked, report };
}

/* ---- A TABLE IS A TABLE (J-3.2) ----
   THE ALLOW-LIST HAS NO colspan, so a merged cell cannot be represented and is
   not smuggled past: a horizontally merged cell is emitted as the cells it
   spans, the first carrying the wording and the rest empty. That is a visible,
   honest approximation rather than a silent one — the row still has the right
   number of columns, which is what a rate card is read by. */
function docxTableHtml(tbl, report, numFn){
  const rows = tbl.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) || [];
  if(!rows.length) return null;
  const head = new Set();
  rows.forEach((tr, i) => {
    const pr = (tr.match(/<w:trPr\b[^>]*>[\s\S]*?<\/w:trPr>/) || [''])[0];
    const h = pr.match(/<w:tblHeader\b([^>]*)>/);
    if(h && !/w:val="(?:0|false|off)"/.test(h[1] || '')) head.add(i);
  });
  const marked = head.size > 0;
  const lines = [], html = [];
  rows.forEach((tr, i) => {
    const cells = tr.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) || [];
    if(!cells.length) return;
    const cs = [], txt = [];
    cells.forEach(tc => {
      const span = Number((tc.match(/<w:gridSpan\b[^>]*w:val="(\d+)"/) || [])[1] || 1);
      const paras = tc.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) || [];
      /* A NUMBERED PARAGRAPH IN A CELL IS COUNTED (23 Sep 2026) in the body's
         own sequence, by the caller's one reading (`numFn`), and wears its
         marker — Word draws it there, and skipping it shifted every number
         after the table. Absent `numFn` the table reads exactly as before. */
      const parts = paras.map(pp => {
        const r = docxRunsHtml(pp, { rich: true });
        const mk = numFn ? numFn(pp) : '';
        return mk ? { html: mk.replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch])) + r.html,
          text: mk + r.text, fields: r.fields } : r;
      });
      if(report) for(const pt of parts) report.fields += pt.fields || 0;
      /* ONE LINE PER CELL, IN THE MARKUP AND IN THE TEXT ALIKE. A <br> inside
         a cell makes richToText flush a line, so a cell holding two paragraphs
         split its ROW across lines and glued the tail of that cell to the next
         cell's value — a different projection from the plain reader's, which
         joins a cell's paragraphs with a space. Two readings of one table is
         what this whole pass exists to stop. The break is worth less than the
         agreement. */
      cs.push(parts.map(x => x.html).filter(h => h !== '').join(' '));
      txt.push(parts.map(x => x.text).join(' ').trim());
      /* The cap is a runaway guard, not a shape rule — a merged cell wider
         than this is a damaged file rather than a rate card, and a cap set at
         a plausible column count left the row SHORT and the table out of
         line. */
      for(let k = 1; k < span && k < 64; k++){ cs.push(''); txt.push(''); }
    });
    /* ---- A HEADER ROW IS ONE THE FILE SAYS IS ONE ----
       `w:tblHeader` is how Word records "repeat this row at the top of each
       page", which is what a header row IS. Calling the first row a header
       whatever it holds gets it wrong on the commonest shape of all — a
       two-column table of terms whose first row is already data — and a <th>
       is read aloud as a column name. Where the file marks NO row, the first
       row is taken as the header, which is the ordinary case and is what a
       reader of a rate card expects. */
    const tag = (marked ? head.has(i) : i === 0) ? 'th' : 'td';
    html.push('<tr>' + cs.map(c => `<${tag}>${c}</${tag}>`).join('') + '</tr>');
    lines.push(txt.join('\t'));
  });
  if(report) report.tables++;
  return { html: `<table><tbody>${html.join('')}</tbody></table>`, lines };
}

/* Read a .docx as STRUCTURE. Same refusals as docxExtract, word for word, so
   a file that could not be read still says the same thing to the person
   holding it. */
/* ============================================================
   THE FILE'S OWN PAGE (Young ruled 25 Sep 2026, over "HaTi — Working copy and
   signing copy": "Their Word file, words changed — the agreed words, set in
   their file's own look: its page size, margins, fonts, header and footer.")
   ============================================================
   Read once, when the file is read, and stored beside the structure report
   (report.layout). The signing copy is its one reader: it draws their paper
   at their page size, inside their margins, in their face, under their header
   and over their footer. NOTHING IS GUESSED — a value the file does not state
   is simply absent, and the signing copy uses its own A4 default for it.
   Every part opened here carries its own small ceiling, as every part the
   reader opens does (DOCX_PARTS). */
const DOCX_LAYOUT_CAP_KB = 256;
/* 1440 twips to the inch, 96 CSS pixels to the inch. */
const docxTwipsPx = v => { const n = Math.abs(Number(v)); return n > 0 ? Math.round(n / 15 * 10) / 10 : null; };
/* The text a header or footer PRINTS, without a page-number field's cached
   digits (that number is the page Word last laid out, not a fact about the
   paper) — and whether it carried one, so the signing copy numbers its own. */
function docxBandText(xml){
  let s = String(xml || '');
  let pageField = false;
  s = s.replace(/<w:fldSimple\b[^>]*w:instr="\s*(?:PAGE|NUMPAGES)\b[^"]*"[^>]*>[\s\S]*?<\/w:fldSimple>/g, () => { pageField = true; return ''; });
  /* A complex field: begin … instrText PAGE … separate … RESULT … end. */
  s = s.replace(/<w:fldChar\b[^>]*w:fldCharType="begin"[^>]*\/>([\s\S]*?)<w:fldChar\b[^>]*w:fldCharType="end"[^>]*\/>/g, (m, inner) => {
    if(/<w:instrText[^>]*>\s*(?:PAGE|NUMPAGES)\b/.test(inner)){ pageField = true; return ''; }
    return m;
  });
  let text = s.replace(/<w:tab\s*\/>/g, ' ').replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<[^>]+>/g, (m, t) => t != null ? decodeXmlEntities(t) : ' ')
    .replace(/\s+/g, ' ').trim();
  /* The words that only ever framed the number ("Page … of …") go with it,
     so the signing copy's own "Page 2 of 6" is not printed beside a stray
     "Page". */
  if(pageField) text = text.replace(/(^|\s)(?:page|p\.|of|sida|av)(?=\s|$)/gi, ' ').replace(/(^|\s)[-–—\/|·]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ').trim();
  return { text: text.slice(0, 240), pageField };
}
function docxLayoutOf(xml, stylesXml, themeXml, bands){
  const secs = String(xml || '').match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g) || [];
  const sec = secs.length ? secs[secs.length - 1] : '';
  const at = (src, tag, name) => { const m = new RegExp('<w:' + tag + '\\b[^>]*\\bw:' + name + '="(-?[0-9.]+)"').exec(src || ''); return m ? m[1] : null; };
  const out = {};
  const w = docxTwipsPx(at(sec, 'pgSz', 'w')), h = docxTwipsPx(at(sec, 'pgSz', 'h'));
  if(w && h && w >= 300 && h >= 300 && w <= 2400 && h <= 3400){ out.pageW = w; out.pageH = h; }
  const mg = { t: docxTwipsPx(at(sec, 'pgMar', 'top')), r: docxTwipsPx(at(sec, 'pgMar', 'right')),
    b: docxTwipsPx(at(sec, 'pgMar', 'bottom')), l: docxTwipsPx(at(sec, 'pgMar', 'left')) };
  if([mg.t, mg.r, mg.b, mg.l].every(v => v != null && v <= 400)) out.margins = mg;
  /* THE FACE AND THE SIZE: the file's defaults, with its default paragraph
     style laid over them — the two places Word itself reads them from. A
     theme font is named through the theme, which is where Word names it. */
  const styles = String(stylesXml || '');
  const defs = (/<w:docDefaults\b[\s\S]*?<\/w:docDefaults>/.exec(styles) || [''])[0];
  const normal = (/<w:style\b[^>]*w:type="paragraph"[^>]*w:default="1"[^>]*>[\s\S]*?<\/w:style>/.exec(styles) || [''])[0];
  const theme = String(themeXml || '');
  const themeFace = which => { const blk = (new RegExp('<a:' + which + 'Font>[\\s\\S]*?<\\/a:' + which + 'Font>').exec(theme) || [''])[0];
    const m = /<a:latin\b[^>]*typeface="([^"]+)"/.exec(blk); return m ? m[1] : ''; };
  const faceIn = src => {
    const rf = /<w:rFonts\b([^>]*)\/?>/.exec(src || '');
    if(!rf) return '';
    const a = (/w:ascii="([^"]+)"/.exec(rf[1]) || [])[1];
    if(a) return a;
    const t = (/w:asciiTheme="([^"]+)"/.exec(rf[1]) || [])[1];
    if(t) return themeFace(/^major/.test(t) ? 'major' : 'minor');
    return '';
  };
  const sizeIn = src => { const m = /<w:sz\b[^>]*w:val="([0-9]+)"/.exec(src || ''); return m ? Number(m[1]) / 2 : null; };
  const face = faceIn(normal) || faceIn(defs);
  const size = sizeIn(normal) || sizeIn(defs);
  if(face && /^[\w .'-]{1,60}$/.test(face)) out.font = face;
  if(size && size >= 6 && size <= 30) out.sizePt = size;
  if(bands && bands.header && bands.header.text) out.header = bands.header.text;
  if(bands && bands.footer && bands.footer.text) out.footer = bands.footer.text;
  if(bands && ((bands.header && bands.header.pageField) || (bands.footer && bands.footer.pageField))) out.pageField = true;
  return Object.keys(out).length ? out : null;
}
/* The small parts the page is read from: the relationships (which header and
   footer the body's section names), the theme (what a theme font IS), and
   that header and footer. Each under its own ceiling; a damaged one reads as
   absent. */
async function docxReadLayout(bytes, entries, xml, parts){
  const cap = DOCX_LAYOUT_CAP_KB * 1024;
  const read = async name => {
    const e = entries.find(x => x.name === name);
    if(!e || e.rawLen === 0xFFFFFFFF || e.rawLen > cap) return '';
    try{
      let raw;
      if(e.method === 0) raw = zipEntryBytes(bytes, e);
      else if(e.method === 8) raw = await inflateRawBytes(zipEntryBytes(bytes, e));
      else return '';
      return new TextDecoder().decode(raw);
    }catch(_){ globalThis.hatiQuiet?.('docx:read', _); return ''; }
  };
  try{
    const secs = String(xml || '').match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/g) || [];
    const sec = secs.length ? secs[secs.length - 1] : '';
    const rels = await read('word/_rels/document.xml.rels');
    const target = kind => {
      const ref = new RegExp('<w:' + kind + 'Reference\\b[^>]*w:type="default"[^>]*r:id="([^"]+)"').exec(sec)
        || new RegExp('<w:' + kind + 'Reference\\b[^>]*r:id="([^"]+)"[^>]*w:type="default"').exec(sec);
      if(!ref) return '';
      const m = new RegExp('<Relationship\\b[^>]*Id="' + ref[1].replace(/[^\w-]/g, '') + '"[^>]*Target="([^"]+)"').exec(rels)
        || new RegExp('<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="' + ref[1].replace(/[^\w-]/g, '') + '"').exec(rels);
      if(!m) return '';
      const t = m[1].replace(/^\/?word\//, '').replace(/^\.\//, '');
      return /^[\w\-./]+\.xml$/.test(t) && !/\.\./.test(t) ? 'word/' + t : '';
    };
    const hName = target('header'), fName = target('footer');
    const bands = {
      header: hName ? docxBandText(await read(hName)) : null,
      footer: fName ? docxBandText(await read(fName)) : null };
    const theme = await read('word/theme/theme1.xml');
    return docxLayoutOf(xml, parts && parts['word/styles.xml'], theme, bands);
  }catch(_){ globalThis.hatiQuiet?.('docx:docxReadLayout', _); return null; }
}

async function docxExtractRich(bytes){
  let entries;
  try{ entries = zipEntries(bytes); }
  catch(e){ throw new Error('this is not a readable .docx file — re-save it from Word and try again'); }
  const doc = entries.find(e => e.name === 'word/document.xml')
    || entries.find(e => /^word\/document[^\/]*\.xml$/.test(e.name));
  if(!doc) throw new Error('no document found inside this file — it is not a Word .docx');
  if(doc.rawLen === 0xFFFFFFFF || doc.rawLen > 30 * 1024 * 1024)
    throw new Error('the document inside this file is too large to read safely');
  const parts = await docxReadParts(bytes, entries, doc.name);
  const xml = parts['word/document.xml'] || parts[doc.name];
  if(!xml) throw new Error('this .docx uses a compression HaTi cannot read — re-save it from Word');
  const out = docxXmlToRich(xml, parts);
  if(!out.text) throw new Error('no readable text found in this Word document');
  /* The file's own page, beside the structure (see docxLayoutOf). Never a
     reason to refuse a file: a page that cannot be read is simply absent. */
  try{ const lay = await docxReadLayout(bytes, entries, xml, parts); if(lay && out.report) out.report.layout = lay; }catch(_){ globalThis.hatiQuiet?.('docx:docxExtractRich', _);}
  return out;
}

/* ---- document-structure line classifier ----
   Contract text keeps its shape as PATTERNS even after extraction to plain
   text: section titles are short ALL-CAPS lines, clauses open with "3.2 ",
   sub-paragraphs are indented. The display layer uses this to render working
   text the way the paper read — headings bold, clause numbers set off —
   WITHOUT altering one stored byte: classification is display-only, so the
   seal, the diffs and the wording are untouched.
     'blank'   — spacing line (kept: it is the document's paragraph rhythm)
     'heading' — short ALL-CAPS title ("RECITALS", "3. CONSIDERATION")
     'clause'  — numbered clause line; the numeric prefix gets set off
     'text'    — everything else, rendered exactly as extracted */
function docLineKind(line){
  const t=String(line==null?'':line).trim();
  if(!t) return 'blank';
  const letters=t.replace(/[^A-Za-z]/g,'');
  // a title is MOSTLY letters — "KES 1,800,000" is caps-and-digits, not a heading
  if(letters.length>=3 && t.length<=80 && !/[a-z]/.test(t)
     && letters.length >= t.replace(/\s/g,'').length*0.5) return 'heading';
  if(/^\d+(?:\.\d+)*[.)]?\s+\S/.test(t)) return 'clause';
  return 'text';
}
// the numeric prefix of a clause line ("3.2", "7.1.4", "12."), '' otherwise
function docClausePrefix(line){
  const m=String(line==null?'':line).match(/^(\s*)(\d+(?:\.\d+)*[.)]?)(\s+\S)/);
  return m?m[2]:'';
}

/* ============================================================
   REBUILDING A DOCUMENT'S STRUCTURE FROM ITS WORDING
   ============================================================
   A contract must never arrive as a wall of prose. Its numbering and its
   bullets are how a reader finds clause 7 and how a negotiation cites it — lose
   them and the document is still all there and no longer usable.

   Two intake faults made exactly that happen, in opposite directions:

     · The PDF fallback scrape collapsed every newline into a space, so the
       whole agreement arrived as one line and became ONE paragraph — recitals,
       clause headings and page footers run together.
     · The structured PDF path is the other extreme: it emits one line per
       VISUAL line, and the old builder made a paragraph out of each, so a
       sentence that wrapped three times became three paragraphs and "1.
       Services" became body text rather than a heading.

   So structure is not taken from the line breaks. It is READ FROM THE WORDING —
   the numbering, the bullet marks, the capitalisation a contract already uses
   to say what its own parts are — and the line breaks are treated as what they
   are: where the page happened to end, which is not information about the
   agreement.

   Nothing is invented. Every character of the text comes out the other side in
   the same order; what changes is which block it sits in. */

/* Page furniture: what the page printed about itself, not what the parties
   agreed. Dropped, because "PAGE 1 OF 4" wedged between a recital and a clause
   heading is noise a reader has to step over on every read. */
const DOC_FURNITURE = /^(?:page\s+\d+\s*(?:of\s+\d+)?\s*[:.]?|\d+\s*\/\s*\d+|[-–—]\s*\d+\s*[-–—]|\d{1,3})$/i;
/* A bullet, in any of the marks a contract actually uses.

   ---- A LETTERED LABEL IS NOT A BULLET, AND IT USED TO BE ONE ----
   (owner-reported 16 Aug 2026, off a Copilot proposal: the wording came back
   reading "(a) Manufacture all products…", and what landed in the contract was
   "• Manufacture all products…" — the letters gone.)

   This pattern used to swallow `(a)`, `a)` and `(iv)` along with the true
   bullet marks, and the branch that uses it STRIPS what it matched. So every
   lettered sub-clause the Copilot drafted, and every one in an uploaded
   contract, arrived with its label thrown away and a bullet in its place.

   That is the same mistake DOC_NUMBERED was written to avoid, and this file
   already states the rule three lines below it: "Both keep their number: it is
   the citation." A lettered limb is cited exactly the same way — clause 1(b) —
   so it keeps its label for exactly the same reason. A bullet mark carries no
   citation and nothing is lost by dropping it. */
const DOC_BULLET = /^\s*(?:[•●▪◦‣·]|[-–—]\s)\s*/;
/* A lettered or roman limb: "(a)", "a)", "(iv)". The label is KEPT. */
const DOC_LABEL = /^\s*(?:\([a-z]\)|[a-z]\)|\([ivxlcdm]+\))\s+\S/i;
/* A numbered clause opener: "3.", "7.1.4", "12)" — the anchor a citation uses. */
/* Capped at three digits on purpose. A clause number is small; a four-digit
   number followed by a full stop is a YEAR — "under the Companies Act, 2015." —
   and reading it as a clause opener invented a clause called "2015" and hung
   the recitals under it. */
const DOC_NUMBERED = /^\s*(\d{1,3}(?:\.\d+)*)[.)]\s+\S/;

/* Has this text lost its line structure entirely? Asked before anything is
   rebuilt, because the repair for a run-on blob (break it apart) is the exact
   opposite of the repair for over-broken lines (join them), and applying either
   to the wrong input makes things worse. */
function docTextIsRunOn(text){
  const t = String(text == null ? '' : text);
  if (!t.trim()) return false;
  const lines = t.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return false;
  const longest = lines.reduce((n, l) => Math.max(n, l.length), 0);
  // one enormous line, or a handful of them, each far longer than any typeset
  // line would be: nothing here came from a layout
  return longest > 400 && (t.length / lines.length) > 300;
}

/* Break a run-on blob at the marks the document itself provides. Conservative
   on purpose — it runs ONLY on text that has no line structure at all, where
   any break is an improvement on none, and it only ever breaks BEFORE a marker
   that a contract uses to start a new part. */
function docBreakRunOn(text){
  return String(text == null ? '' : text)
    // page furniture, onto its own line so it can be dropped
    .replace(/\s+(PAGE\s+\d+\s+OF\s+\d+\s*[:.]?)\s*/gi, '\n$1\n')
    // the landmarks every agreement shares
    .replace(/\s+(RECITALS?\s*[:.])/gi, '\n\n$1\n')
    .replace(/\s+(NOW,?\s+THEREFORE[^.]*?as follows\s*[:.])/gi, '\n\n$1\n')
    .replace(/\s+(IT IS HEREBY AGREED\s*[:.])/gi, '\n$1\n')
    // a bullet mark mid-flow starts a new item
    .replace(/\s+([•●▪◦‣])\s*/g, '\n$1 ')
    // a numbered clause opener followed by a capital starts a new clause
    // three digits at most, and never straight after a comma: "Companies Act,
    // 2015. RECITALS" is a year ending a sentence, not clause 2015
    .replace(/([^,\d])\s+(\d{1,3}(?:\.\d+)*[.)])\s+(?=[A-Z“"])/g, '$1\n$2 ')
    // an ALL-CAPS run of two or more words ending in a colon is a heading
    .replace(/\s+((?:[A-Z][A-Z&'’-]+\s+){1,7}[A-Z][A-Z&'’-]+\s*:)\s*/g, '\n\n$1\n')
    .replace(/\n{3,}/g, '\n\n');
}

/* Was this line cut off by the edge of the page, or did it end?

   The question the whole join rests on, and it is asked conservatively: a line
   only continues the one above it when there is POSITIVE evidence of a wrap —
   it starts in lower case, or the line above stopped on a comma, a dash or an
   open bracket. A missed join leaves two paragraphs where there should be one,
   which is untidy; a wrong join welds a heading or a reference line onto the
   sentence after it, which changes how the document reads. */
const docLineWraps = (prev, next) =>
  /^[a-z(]/.test(String(next || '')) || /[,;:(\[“‘—–-]\s*$/.test(String(prev || ''));

/* The document, as blocks. Returns an array of
   { kind:'h1'|'h2'|'li'|'oli'|'p', text, num } so both the rich builder and any
   other renderer read one description of the structure rather than each
   deriving its own and disagreeing. */
function docBlocksFromText(text){
  let src = String(text == null ? '' : text);
  if (docTextIsRunOn(src)) src = docBreakRunOn(src);
  const raw = src.split(/\r?\n/).map(l => l.replace(/\s+$/, ''));
  const blocks = [];
  let seenTitle = false;
  let open = null;                       // the paragraph or item being built
  const close = () => { if (open && open.text.trim()) blocks.push(open); open = null; };
  for (const line of raw){
    const t = line.trim();
    if (!t){ close(); continue; }
    if (DOC_FURNITURE.test(t)){ close(); continue; }

    const kind = docLineKind(t);
    const numbered = DOC_NUMBERED.exec(t);
    const bulleted = !numbered && DOC_BULLET.test(t) && /[A-Za-z]/.test(t.replace(DOC_BULLET, ''));
    /* Asked BEFORE the bullet, though the two can no longer both match: the
       order is the statement that a label outranks a mark, so a pattern widened
       later cannot quietly turn a citation back into a bullet. */
    const labelled = !numbered && !bulleted && DOC_LABEL.test(t);

    if (kind === 'heading'){
      close();
      blocks.push({ kind: seenTitle ? 'h2' : 'h1', text: t });
      seenTitle = true;
      continue;
    }
    if (bulleted){
      close();
      open = { kind: 'li', text: t.replace(DOC_BULLET, '').trim() };
      continue;
    }
    /* A LABELLED LIMB IS A PARAGRAPH THAT KEEPS ITS LABEL. Not a list item:
       a list draws its own marker, and no list marker in any browser renders
       "(a)" — the label would have to be thrown away to make room for it, which
       is the fault. As an ordinary paragraph the label is simply part of the
       wording, which is what it is on paper; the renderers already read it back
       (RL_MARKER in js/redline.js) and hang the wrapped lines under it. And
       because it is a paragraph, the line below it JOINS when it is a wrap —
       docLineWraps, the same rule every other paragraph gets. */
    if (labelled){
      close();
      open = { kind: 'p', text: t };
      continue;
    }
    if (numbered){
      close();
      const body = t.slice(numbered[0].length - 1).trim();
      /* A short numbered line with no sentence in it is a clause TITLE —
         "4. Payment Terms" — and a reader navigates by those. A long one is the
         clause itself. Both keep their number: it is the citation. */
      if (body.length <= 60 && !/[.;]/.test(body)){
        blocks.push({ kind: 'h2', text: t });
        seenTitle = true;
      } else {
        open = { kind: 'oli', text: body, num: numbered[1] };
      }
      continue;
    }
    /* An ordinary line. It CONTINUES the block above when that block was cut
       off mid-sentence, or when this line starts in lower case — which is what
       a wrapped line looks like. Otherwise it starts a paragraph of its own. */
    if (open && docLineWraps(open.text, t)){
      open.text += ' ' + t;
      continue;
    }
    close();
    open = { kind: 'p', text: t };
  }
  close();
  return blocks;
}

/* The blocks as rich HTML — the format the whole negotiation model reads.
   Consecutive items are gathered into one list so the numbering is a list's
   numbering rather than characters that happen to look like one. */
function docRichFromText(text){
  const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const blocks = docBlocksFromText(text);
  const out = [];
  let list = null;                        // { tag:'ol'|'ul', items:[], start }
  const flush = () => {
    if (!list) return;
    const start = list.tag === 'ol' && list.start > 1 ? ` start="${list.start}"` : '';
    out.push(`<${list.tag}${start}>${list.items.map(x => `<li>${e(x)}</li>`).join('')}</${list.tag}>`);
    list = null;
  };
  for (const b of blocks){
    if (b.kind === 'li' || b.kind === 'oli'){
      const tag = b.kind === 'li' ? 'ul' : 'ol';
      if (!list || list.tag !== tag){
        flush();
        list = { tag, items: [], start: b.num ? parseInt(b.num, 10) || 1 : 1 };
      }
      list.items.push(b.text);
      continue;
    }
    flush();
    out.push(`<${b.kind}>${e(b.text)}</${b.kind}>`);
  }
  flush();
  return out.join('');
}

/* ============================================================
   WRITING A .docx — a redline as NATIVE TRACK CHANGES
   ============================================================
   Exporting a negotiated document as marked-up wording is the point at which
   HaTi has to speak Word's language rather than its own. Two failures were
   available, and the export had to be built to make both impossible:

   1. SHIPPING THE USER INTERFACE. The redline on screen is not only the
      document — it carries the pointers that make the screen usable: the
      #L-002 badge beside every change, the initials welded to an insertion, the
      ids the sidebar scrolls to. Those are furniture. Exported verbatim they
      arrive in a counterparty's Word document as literal text reading "#L-002"
      wedged between two clauses, and nobody can tell from the file whether that
      is our tooling leaking or a defined term they are supposed to know. So
      they are stripped FIRST, before a single run is emitted, by a function
      that names them and can be tested on its own.

   2. SHIPPING THE REDLINE AS COLOUR. <ins> and <del> mean something exact in
      this product, and flattening them to green and red text — or worse, to
      accepted wording — hands over a document in which the reviewer cannot
      accept or reject anything. A tracked change has to arrive as a tracked
      change: <w:ins> and <w:del>, with struck wording preserved in <w:delText>
      exactly as Word preserves it, which is what makes Accept and Reject work
      in the reviewer's own copy.

   Structure is preserved on the way through for the same reason it is preserved
   on screen — a legal list that arrives as one paragraph is a different
   document. A list item comes out as its own paragraph, its number in a
   hanging gutter — the number the RECORD gives it, written as text with a
   real tab (4 Oct 2026, f492: Word's automatic numbering was invisible to the
   import's reader and counted every list in the file as one). The numbering
   definition is still shipped, for a stage that has no reading to ask. */

/* ---- the furniture, named ----
   Every one of these is something HaTi drew for a reader looking at a screen.
   None of it is wording anybody agreed to. */
/* ---- AND THE NEGOTIATE PAPER'S OWN (4 Oct 2026, f492) ----
   The Word file is drawn from the same canvas the Negotiate page draws, and
   that canvas carries screen furniture this list did not name: the ladder
   chip beside a heading ("Step 1 · your ask"), the line under a clause saying
   what its baseline equals on the ladder, a status chip ("Formatting only",
   "#CHG-004 accepted"), the numbering-gap notice and the reviewer's
   "showing your clauses" line. MEASURED on a negotiated contract: "Step 1 ·
   your ask" went to the counterparty as a line of the payment clause, and a
   file they sent back untouched filed it as their wording. Every one of them
   is screen, and so is every <button> — no wording is ever inside one, which
   is why docxStripUiBadges drops the element by name as well. */
const DOCX_UI_CLASSES = ['change-tag-badge', 'rl-authormark', 'lab-tag', 'lab-tagwho',
  'lab-tagvis', 'lab-authorpill', 'lab-pilldepth', 'lab-stacktrail', 'lab-stackid',
  'lab-stackarrow', 'lab-stacklabel', 'lab-chip', 'clause-tools', 'clause-tool',
  'badge', 'ui-btn', 'rl-rung', 'rl-baseline', 'nego-note', 'nego-gaps', 'rl-rv-docnote', 'rl-pt'];
/* The id series the lab stamps on a change: L-001, L-002, … Matched as a whole
   id so a clause genuinely called "L-shaped premises" is untouched. */
const DOCX_UI_ID = /^L-\d+$/;

const _dxTagOpen = name => new RegExp(
  '<' + name + '(?=[\\s>/])[^>]*>|<' + name + '>', 'i');

/* Remove one element and everything inside it, matching nesting properly.
   `test(attrs, name)` decides, from the opening tag's attributes and name,
   whether this element is furniture. */
function _dxDropElements(html, test){
  let out = '', i = 0;
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>])*?)(\/?)>/g;
  let m;
  while ((m = tag.exec(html))){
    const [full, close, name, attrs, selfClose] = m;
    if (close || selfClose || !test(attrs || '', name)){ continue; }
    out += html.slice(i, m.index);
    /* Walk forward to this element's own closing tag, counting nested opens of
       the same name — a badge inside a badge is not this one's end. */
    const inner = new RegExp('<(/?)' + name + '(?=[\\s>/])[^>]*>|<(/?)' + name + '>', 'gi');
    inner.lastIndex = m.index + full.length;
    let depth = 1, mm;
    while (depth > 0 && (mm = inner.exec(html))){
      if ((mm[1] || mm[2]) === '/') depth--; else depth++;
    }
    i = depth === 0 && mm ? inner.lastIndex : html.length;
    tag.lastIndex = i;
  }
  return out + html.slice(i);
}

/* Strip every UI badge out of an export string.

   Exported as its own function on purpose: "does this markup still carry a
   change id" is a question worth being able to ask of a string directly, and a
   check buried inside the writer could only be tested through a whole ZIP. */
function docxStripUiBadges(html){
  let s = String(html == null ? '' : html);
  const classRe = new RegExp('class\\s*=\\s*("|\')[^"\']*\\b(?:'
    + DOCX_UI_CLASSES.join('|') + ')\\b[^"\']*\\1', 'i');
  s = _dxDropElements(s, (attrs, name) => /^button$/i.test(name) || classRe.test(attrs)
    || /\bdata-change-id\s*=/i.test(attrs)
    || (/\bid\s*=\s*("|')([^"']*)\1/i.exec(attrs) || [])[2] !== undefined
       && DOCX_UI_ID.test((/\bid\s*=\s*("|')([^"']*)\1/i.exec(attrs) || [])[2]));
  /* A badge that was never an element — "#L-002 · draft" pasted into wording by
     an older renderer. Anchored to the badge's exact shape so a cross-reference
     a lawyer actually wrote ("see L-002 of the schedule") is left alone. */
  s = s.replace(/#L-\d{2,}(?:\s*·\s*draft)?/g, '');
  return s;
}

/* ---- HTML → a flat run stream ----
   Deliberately a scanner rather than a DOM walk: this has to run in the export
   path on a server or in a test with no document, and the input is markup this
   product generated, not arbitrary web HTML. */
/* `td` and `th` are on this list for the same reason `tr` is: without them a
   row's cells were concatenated with no separator at all, so a two-column rate
   card left HaTi reading "ServiceRate". The segmenter below normally lifts a
   table out before this tokeniser sees it; this is what catches one that is
   nested or malformed. */
const DOCX_BLOCK_TAGS = /^(?:p|div|h[1-6]|li|tr|td|th|blockquote|section|article|ol|ul|table|tbody|thead|tfoot)$/i;
/* Elements HTML never closes, which the paper-container count must not wait
   for. */
const DOCX_VOID_TAGS = /^(?:br|img|input|hr|meta|link|col|area|base|wbr|source|embed|param|track)$/i;
/* THE PAPER'S OWN LINES, by the class the paper draws them with (see
   docxRunsFromHtml): the ruled lines at the foot, the template-and-law line,
   and the head the paper makes from the record when a document has none. */
const DOCX_PAPER_CLASSES = /\b(?:rl-paper-foot|rl-paper-sub|rl-paper-label)\b/;
/* Collapse runs of whitespace as HTML does — EXCEPT a tab, which in this
   product's wording is the separator between a clause number and its words and
   is what Word needs to reach the tab stop. Spaces either side of one go with
   it, so a marker written by the reader and one typed by a person come out the
   same. */
const _dxSpace = t => String(t == null ? '' : t)
  .replace(/[^\S\t]+/g, ' ').replace(/ *\t */g, '\t');
/* HTML'S OWN NAMED CHARACTERS (the owner's list, 27 Sep 2026): the markup this
   writer reads is HTML, and HTML has names XML does not (&middot;, &nbsp;,
   &mdash;…). decodeXmlEntities knows only XML's five, so the Word file printed
   "&middot;" as seven characters under the title. The common ones are read
   here; an unknown name is left as written. */
const DOCX_HTML_NAMED = { nbsp: '\u00a0', middot: '\u00b7', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026',
  lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', bull: '\u2022', copy: '\u00a9',
  reg: '\u00ae', sect: '\u00a7', para: '\u00b6', times: '\u00d7', deg: '\u00b0', euro: '\u20ac',
  pound: '\u00a3', rarr: '\u2192', larr: '\u2190', thinsp: '\u2009', ensp: '\u2002', emsp: '\u2003' };
const _dxHtmlText = t => decodeXmlEntities(String(t).replace(/&([a-z]+);/gi, (m, n) =>
  Object.prototype.hasOwnProperty.call(DOCX_HTML_NAMED, n) ? DOCX_HTML_NAMED[n] : m));
function docxRunsFromHtml(html){
  const src = docxStripUiBadges(html);
  const paras = [];
  let cur = null;
  const fmt = { strong: 0, em: 0, u: 0 };
  let ins = 0, del = 0;
  /* WHO MADE THIS MARK (the owner's list, 27 Sep 2026): an <ins>/<del> may say
     whose change it is (data-author). The innermost mark that names someone
     wins; one that names nobody falls back to the file's own author. */
  const who = [];
  let list = [];                               // the ol/ul nesting, innermost last
  /* ---- THE SHAPE THE PARAGRAPH IS ALREADY WEARING (Young asked 10 Sep 2026) ----
     *"Can we also ensure that when exported to Microsoft Word, the structure is
     not lost nor is the spacing."*

     It is READ OFF THE MARKUP rather than re-derived, and that is what makes
     this one reading rather than two: `hati-lv-N` is where the line sits (the
     Word reader wrote it off a file's own indent, or the writing bar off a
     press), `rl-hang` says the marker is in a gutter, `hati-tight` that the
     line has no space after it, `hati-pb` that a page ends there. A second
     opinion here — asking redlineSplitMarker again, say — would be a cross-
     module read this file cannot make at load and a reading that could drift
     from the class the paper is drawn by. */
  let pending = null;
  /* ---- A LIST ITEM GOES OUT WITH ITS OWN NUMBER ON IT (4 Oct 2026, f492) ----
     A list used to leave as Word's AUTOMATIC numbering: one shared list for
     the whole file. Three faults in one. The numbers were not in the file's
     text, so the import's reader — which reads the words on the page — read
     "1. The Supplier shall supply…" back as "The Supplier shall supply…" and
     filed clause 1 as changed. Every list in the file continued ONE count, so
     a clause whose list starts again at 1 (or at 3, with `start`) printed
     whatever number the previous list had reached. And a list inside a list
     printed "1." where the record says "1.1.".

     So an item now carries the mark the RECORD gives it — richListMark, the
     very reading richToText projects the record with — as text, then a real
     tab, in a hanging indent: exactly the shape every received contract's
     numbers already leave in (rl-hang). One way for a number to go out, and
     the file reads back with the numbers the record has, by construction.
     WHAT THIS COSTS: Word does not renumber such a list by itself when a
     line is added to it in Word — the same as every uploaded contract's
     numbering always has. A stage without js/richdoc.js on it (a bare
     require of this file) has no reading to ask and writes the automatic
     list it always wrote. */
  const listMark = (typeof window !== 'undefined' && typeof window.richListMark === 'function')
    ? window.richListMark : null;
  const lists = [];                            // { tag, attrs, i, path, ulDepth, next }, innermost last
  const attrOf = (attrs, k) => {
    const mm = new RegExp('(?:^|\\s)' + k + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(attrs || '');
    return mm ? (mm[1] != null ? mm[1] : mm[2] != null ? mm[2] : mm[3]) : null;
  };
  /* ---- THE PAPER'S OWN LINES (4 Oct 2026, f492) ----
     The paper draws three things that are not the agreement's wording: the
     ruled line per party at its foot, the template-and-law line under the
     title, and — where the document has no front matter of its own — a head
     made from the record's name. They go into the file, because the file is
     the paper, and they go in WEARING A STYLE OF THEIR OWN (HatiPaper…), so
     both readers leave them out again: the rule the seal already follows when
     it takes the signature block off before hashing. MEASURED before: the
     signature lines came back as wording of the last clause on all twelve
     templates, and a head made from the record's name came back as two new
     clauses. Counted by name, as docxHtmlBlocks counts a table: a container
     is closed by its own closing tag and not by the first one that matches. */
  const paper = [];                            // { name, at }: open paper containers
  const opens = {};                            // how deep each element name is open
  const classOf = attrs => (/\bclass\s*=\s*("|')([^"']*)\1/i.exec(attrs || '') || [])[2] || '';
  const open = () => {
    if (!cur){
      cur = { runs: [], list: (list.length && !listMark) ? list[list.length - 1] : null,
        level: listMark ? Math.min(DOCX_LEVEL_MAX, list.length) : Math.max(0, list.length - 1), heading: 0 };
      if (paper.length) cur.paper = true;
      if (pending){ Object.assign(cur, pending); pending = null; }
    }
    return cur;
  };
  const shapeOf = attrs => {
    const cls = classOf(attrs);
    const lv = /\bhati-lv-([123])\b/.exec(cls);
    return { level: lv ? Number(lv[1]) : 0, hang: /\brl-hang\b/.test(cls),
      tight: /\bhati-tight\b/.test(cls), pageBreak: /\bhati-pb\b/.test(cls),
      toc: /\bhati-toc\b/.test(cls), sign: /\brl-sigline\b/.test(cls) };
  };
  /* ---- THE WRITER WRITES NO PARAGRAPH FOR WHITESPACE (owner-reported 11 Sep 2026) ----
     *"massive blank gaps between the clauses"* — 32 paragraphs exported, 21 of
     them empty. The paper is built from INDENTED markup; a browser ignores the
     newline-and-indent between two blocks, and this scanner did not: _dxSpace
     collapsed each gap to one space, push() made that space a run, and a run
     was enough to keep the paragraph. So a paragraph is written only where a
     run carries a VISIBLE character, or where it was `forced` — a <br>, which
     is how a blank line somebody typed is stored (sanitizeRich keeps no empty
     block without one), or a page break. The styles' spacing is not touched:
     it was right, and was being applied to paragraphs that should not exist. */
  const close = () => {
    if (cur && cur.marker){
      /* The mark leads the line, and it belongs to whoever's the wording is:
         an item somebody inserted whole is inserted with its number, one
         struck whole is struck with it, anything else keeps it. The spaces
         the markup left before the first word go — the tab is the gap. */
      const said = cur.runs.filter(r => /\S/.test(r.text));
      const all = k => said.length > 0 && said.every(r => r.mark === k);
      const mk = all('ins') ? 'ins' : all('del') ? 'del' : 'keep';
      if (cur.runs.length) cur.runs[0].text = cur.runs[0].text.replace(/^[^\S\t]+/, '');
      const run = { mark: mk, bold: false, italic: false, under: false, text: cur.marker + '\t' };
      if (mk !== 'keep' && said[0].author) run.author = said[0].author;
      cur.runs.unshift(run);
      cur.marker = '';
    }
    if (cur && cur.paper && cur.runs.length){
      cur.runs[0].text = cur.runs[0].text.replace(/^\s+/, '');
      const z = cur.runs[cur.runs.length - 1];
      z.text = z.text.replace(/\s+$/, '');
    }
    if (cur && (cur.runs.some(r => /\S/.test(r.text)) || cur.forced)) paras.push(cur);
    cur = null;
  };
  const push = text => {
    if (!text) return;
    const p = open();
    const last = p.runs[p.runs.length - 1];
    const mark = ins > 0 ? 'ins' : del > 0 ? 'del' : 'keep';
    const bold = fmt.strong > 0, italic = fmt.em > 0, under = fmt.u > 0;
    const author = mark === 'keep' ? '' : (who.filter(Boolean).pop() || '');
    if (last && last.mark === mark && last.bold === bold && last.italic === italic
        && last.under === under && (last.author || '') === author){ last.text += text; return; }
    p.runs.push(author ? { mark, bold, italic, under, text, author } : { mark, bold, italic, under, text });
  };
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>])*?)(\/?)>/g;
  let i = 0, m;
  while ((m = tag.exec(src))){
    push(_dxHtmlText(_dxSpace(src.slice(i, m.index))));
    i = m.index + m[0].length;
    const closing = m[1] === '/', name = m[2].toLowerCase(), selfClose = m[4] === '/';
    if (!selfClose && !DOCX_VOID_TAGS.test(name)){
      if (closing){
        const top = paper[paper.length - 1];
        if (top && top.name === name && top.at === (opens[name] || 0)) paper.pop();
        opens[name] = Math.max(0, (opens[name] || 0) - 1);
      } else {
        opens[name] = (opens[name] || 0) + 1;
        if (DOCX_PAPER_CLASSES.test(classOf(m[3]))) paper.push({ name, at: opens[name] });
      }
    }
    if (name === 'br'){ close(); open().forced = true; continue; }
    const authorOf = () => decodeXmlEntities((/\bdata-author\s*=\s*"([^"]*)"/i.exec(m[3] || '') || [])[1] || '').trim();
    if (name === 'ins'){ closing ? (ins = Math.max(0, ins - 1), who.pop()) : (ins++, who.push(authorOf())); continue; }
    if (name === 'del' || name === 's' || name === 'strike'){
      closing ? (del = Math.max(0, del - 1), who.pop()) : (del++, who.push(authorOf())); continue;
    }
    if (name === 'strong' || name === 'b'){ closing ? (fmt.strong = Math.max(0, fmt.strong - 1)) : fmt.strong++; continue; }
    if (name === 'em' || name === 'i'){ closing ? (fmt.em = Math.max(0, fmt.em - 1)) : fmt.em++; continue; }
    if (name === 'u'){ closing ? (fmt.u = Math.max(0, fmt.u - 1)) : fmt.u++; continue; }
    if (name === 'ol' || name === 'ul'){
      /* An item whose only wording is the list under it still prints its own
         mark, on a line of its own, as the record's projection does. */
      if (pending && pending.marker) open();
      close();
      if (closing){ list.pop(); lists.pop(); }
      else {
        list.push(name === 'ol' ? 'ol' : 'ul');
        const up = lists[lists.length - 1];
        lists.push({ tag: name.toUpperCase(), attrs: m[3] || '', i: 0, next: [],
          path: up ? up.next : [], ulDepth: up ? up.ulDepth + (up.tag === 'UL' ? 1 : 0) : 0 });
      }
      continue;
    }
    if (DOCX_BLOCK_TAGS.test(name)){
      if (closing && name === 'li' && pending && pending.marker) open();
      close();
      if (!closing && !selfClose){
        /* Held until the paragraph is opened by its first run: a block with no
           wording at all — which is where a page break lives — still has to
           carry its shape, so `close()` is told to keep it. */
        const sh = shapeOf(m[3]);
        if (/^h([1-6])$/i.test(name)) open().heading = Number(name[1]);
        else if (name === 'li' && listMark && lists.length){
          const L = lists[lists.length - 1];
          const r = listMark({ tagName: L.tag, getAttribute: k => attrOf(L.attrs, k) }, L.i++, L.path, L.ulDepth);
          L.next = (r && r.next) || [];
          pending = Object.assign(sh, { marker: String((r && r.prefix) || '').trim(), hang: true,
            level: Math.min(DOCX_LEVEL_MAX, lists.length - 1) });
        }
        else if (/^(?:p|li|div)$/i.test(name)) pending = sh;
        if (sh.pageBreak){ open(); Object.assign(cur, sh); cur.forced = true; }
      }
      continue;
    }
  }
  push(_dxHtmlText(_dxSpace(src.slice(i))));
  close();
  return paras;
}

const _dxX = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/* One run's properties. Emitted even when empty, because Word reads a missing
   w:rPr and an empty one identically and the constant shape is easier to read
   in a diff of the generated XML. */
function _dxRunProps(r){
  return (r.bold ? '<w:b/>' : '') + (r.italic ? '<w:i/>' : '') + (r.under ? '<w:u w:val="single"/>' : '');
}
/* A TAB IS A TAB, and in a contract it is the one that matters: it is what
   takes the wording from a clause number to the tab stop, so a hanging indent
   reads as a gutter rather than as a number welded to the first word. Written
   as a space — which is what this writer did — Word draws the whole second
   column of an agreement a few characters out of line. `w:tab` is a run child
   in OOXML, so the run keeps its own dressing across the break. */
function _dxRun(r){
  const pr = _dxRunProps(r);
  const t = r.mark === 'del' ? 'w:delText' : 'w:t';
  const body = String(r.text == null ? '' : r.text).split('\t')
    .map((seg, i) => (i ? '<w:tab/>' : '')
      + (seg ? `<${t} xml:space="preserve">${_dxX(seg)}</${t}>` : '')).join('');
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${body}</w:r>`;
}

/* The whole point of the writer: a run inside <ins> becomes <w:ins>, a run
   inside <del> becomes <w:del> with its wording kept in w:delText. Word then
   shows the file as a tracked-changes document a reviewer can accept or reject
   — the same two verbs HaTi offers, on their side of the wire. */
/* Word's own step, and the one this writer already uses for a list paragraph.
   HaTi's gutter is 2.6em, which at an 11pt body is about 28pt — near enough to
   Word's half-inch default that using the default is honest, and it means an
   exported contract lines up with everything else Word sets. */
const DOCX_STEP = 720;
/* The printable width of the page this writer's own DOCX_SECT sets: 11906 wide
   less a 1134 margin each side. Derived rather than typed, so a page size change
   moves the contents page's numbers with it. */
const DOCX_TOC_STOP = 11906 - 1134 - 1134;
function docxTrackedParagraphXml(p, state){
  const props = [];
  /* The paper's own lines wear HaTi's paper styles, which is how both readers
     know them again (docxIsPaperPara): a ruled line per party, a title, or a
     plain line. */
  if (p.paper) props.push(`<w:pStyle w:val="${p.sign ? 'HatiPaperSign' : p.heading ? 'HatiPaperTitle' : 'HatiPaper'}"/>`);
  else if (p.heading) props.push(`<w:pStyle w:val="Heading${Math.min(p.heading, 6)}"/>`);
  else if (p.list) props.push('<w:pStyle w:val="ListParagraph"/>');
  if (p.list) props.push(`<w:numPr><w:ilvl w:val="${p.level || 0}"/>`
    + `<w:numId w:val="${p.list === 'ol' ? 2 : 1}"/></w:numPr>`);
  /* ---- THE STRUCTURE GOES OUT AS WELL AS IN ----
     A REAL HANGING INDENT AND A REAL TAB STOP, which is what makes a clause
     number sit in its own gutter in Word rather than welded to the wording: the
     marker starts at `left - hanging`, the tab takes the wording to `left`, and
     every wrapped line hangs there too. Without the tab stop Word advances to
     its own default and the second column of a whole contract is a few pixels
     out from where the drafter put it. */
  let ind = '';
  if (!p.list && (p.hang || p.level || p.toc)){
    const level = Math.max(0, Math.min(3, p.level || 0));
    const left = DOCX_STEP * (level + (p.hang ? 1 : 0));
    /* A CONTENTS ROW GOES BACK AS ONE. Word says "this line has a right-hand
       number" with a RIGHT tab stop and a dot leader, which is what the reader
       reads it by — so an exported contents page comes back through the round
       trip as a contents page rather than as a run of ordinary lines.
       DOCX_TOC_STOP is the printable width this writer's own section already
       sets: the page less its two margins, so the number lands on the margin
       rather than at a number typed twice. */
    const stops = [];
    if (left) stops.push(`<w:tab w:val="left" w:pos="${left}"/>`);
    if (p.toc) stops.push(`<w:tab w:val="right" w:pos="${DOCX_TOC_STOP}" w:leader="dot"/>`);
    if (stops.length) props.push(`<w:tabs>${stops.join('')}</w:tabs>`);
    if (left) ind = `<w:ind w:left="${left}"${p.hang ? ` w:hanging="${DOCX_STEP}"` : ''}/>`;
  }
  /* THE FILE SAID NO SPACE AFTER THIS LINE, which is how a label sits above its
     value. Everything else takes the document's own default from the Normal
     style rather than a number repeated on every paragraph. */
  if (p.tight) props.push('<w:spacing w:after="0"/>');
  /* Word's own order is w:spacing THEN w:ind (CT_PPrBase); the other way
     round a strict reader refuses the paragraph (bug log). */
  if (ind) props.push(ind);
  /* ---- A CLAUSE STRUCK WHOLE TAKES ITS PARAGRAPH MARK WITH IT ----
     Word marks the paragraph MARK as deleted separately from the words. Without
     it, accepting a deletion in Word leaves an empty paragraph where the clause
     was — so the reviewer accepts every change and still has to tidy up after
     us, on a document we sent them. */
  const runs = (p.runs || []).filter(r => r.text);
  if (runs.length && runs.every(r => r.mark === 'del'))
    props.push(`<w:rPr><w:del w:id="${state.id++}" w:author="${_dxX(runs[0].author || state.author)}" w:date="${state.date}"/></w:rPr>`);
  const brk = p.pageBreak ? '<w:r><w:br w:type="page"/></w:r>' : '';
  /* ---- THE NOTES GO OUT AS WORD COMMENTS, ON THE WORDS THEY ARE ABOUT ----
     (Young asked 11 Sep 2026.) A comment whose quoted words sit in this
     paragraph gets its range opened before the first run holding them and
     closed, with its reference, after the last. Found once, first paragraph
     wins; a reply takes its parent's range. The match is whitespace-tolerant
     and case-blind, the same reading the paper's own marks use. Nothing here
     touches the wording. */
  const runs2 = (p.runs || []).filter(r => r.text);
  const pre = [], post = [];
  if (state.comments && state.comments.length && runs2.length){
    let full = ''; const starts = [];
    for (const r of runs2){ starts.push(full.length); full += String(r.text); }
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const cm of state.comments){
      if (cm.placed) continue;
      /* A QUOTE ACROSS PARAGRAPHS (11 Sep 2026): a Word comment range is opened
         and closed inside one paragraph here, so the range goes on the longest
         of the quote's lines — the words the note is most about — and the
         comment still carries the whole quote in its own text. */
      const q = String(cm.quote || '').split('\n').map(l => l.replace(/\s+/g, ' ').trim())
        .sort((a, b) => b.length - a.length)[0] || '';
      if (!q) continue;
      let re; try { re = new RegExp(q.split(' ').map(esc).join('\\s+'), 'i'); } catch (e){ globalThis.hatiQuiet?.('docx:docxTrackedParagraphXml', e); continue; }
      const m = re.exec(full);
      if (!m) continue;
      const a = m.index, b = a + m[0].length;
      let i0 = -1, i1 = -1;
      for (let i = 0; i < runs2.length; i++){
        const ns = starts[i], ne = ns + String(runs2[i].text).length;
        if (ne <= a || ns >= b) continue;
        if (i0 < 0) i0 = i;
        i1 = i;
      }
      if (i0 < 0) continue;
      cm.placed = true;
      (pre[i0] = pre[i0] || []).push(`<w:commentRangeStart w:id="${cm.wid}"/>`);
      (post[i1] = post[i1] || []).push(`<w:commentRangeEnd w:id="${cm.wid}"/><w:r><w:commentReference w:id="${cm.wid}"/></w:r>`);
    }
  }
  let ri = -1;
  const body = brk + (p.runs || []).map(r => {
    if (!r.text) return '';
    ri += 1;
    const one = r.mark === 'ins'
      ? `<w:ins w:id="${state.id++}" w:author="${_dxX(r.author || state.author)}" w:date="${state.date}">${_dxRun(r)}</w:ins>`
      : r.mark === 'del'
      ? `<w:del w:id="${state.id++}" w:author="${_dxX(r.author || state.author)}" w:date="${state.date}">${_dxRun(r)}</w:del>`
      : _dxRun(r);
    return (pre[ri] ? pre[ri].join('') : '') + one + (post[ri] ? post[ri].join('') : '');
  }).join('');
  return `<w:p>${props.length ? `<w:pPr>${props.join('')}</w:pPr>` : ''}${body}</w:p>`;
}

/* ---- A TABLE LEAVES HaTi AS A TABLE (J-3.2, the other direction) ----
   J-3.2 put real tables into uploaded contracts for the first time, and the
   Word round trip is the documented channel for redlining a received one — so
   from that day the .docx HaTi SENDS had to carry one too. It did not: the
   writer had no table support at all, and a schedule of rates left as two
   ordinary paragraphs. The counterparty was shown a commercial table run
   together, and the same mangled text came back through the round trip and
   filed a phantom change on a clause nobody had touched.

   THE TABLE IS LIFTED OUT BEFORE THE TOKENISER SEES IT, rather than the
   tokeniser being taught about cells: every existing caller then reads
   byte-identically, and the cell's own wording goes through the SAME
   paragraph builder as everything else, so a tracked insertion inside a cell
   is a real <w:ins> like any other. The nesting is COUNTED, not matched — the
   docxTopBlocks lesson, on the way out. */
function docxHtmlBlocks(html){
  const out = [];
  const re = /<(table)\b[^>]*>|<\/table>/gi;
  let m, depth = 0, start = -1, at = 0;
  while((m = re.exec(html))){
    const opening = !/^<\//.test(m[0]);
    if(opening){
      if(!depth){ start = m.index; if(m.index > at) out.push({ kind: 'html', html: html.slice(at, m.index) }); }
      depth++;
    } else if(depth){
      depth--;
      if(!depth){ out.push({ kind: 'table', html: html.slice(start, m.index + m[0].length) }); at = m.index + m[0].length; }
    }
  }
  if(at < html.length) out.push({ kind: 'html', html: html.slice(at) });
  return out.filter(b => b.kind === 'table' || (b.html || '').trim());
}
/* The rows and cells of one table, as HTML. A row with no cells is dropped
   rather than emitted empty — OOXML refuses a <w:tr> with no <w:tc>. */
function docxHtmlTableRows(html){
  const rows = [];
  (html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || []).forEach(tr => {
    const cells = (tr.match(/<(?:td|th)\b[^>]*>[\s\S]*?<\/(?:td|th)>/gi) || [])
      .map(c => c.replace(/^<(?:td|th)\b[^>]*>/i, '').replace(/<\/(?:td|th)>$/i, ''));
    if(cells.length) rows.push(cells);
  });
  return rows;
}
function _dxTableXml(rows, state){
  const cols = rows.reduce((n, r) => Math.max(n, r.length), 0) || 1;
  const w = Math.floor(9638 / cols);
  const grid = '<w:tblGrid>' + Array.from({ length: cols }, () => `<w:gridCol w:w="${w}"/>`).join('') + '</w:tblGrid>';
  const pr = '<w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>'
    + ['top','left','bottom','right','insideH','insideV']
      .map(e => `<w:${e} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('')
    + '</w:tblBorders></w:tblPr>';
  const body = rows.map(r => {
    const cells = [];
    for(let i = 0; i < cols; i++){
      const paras = docxRunsFromHtml(r[i] == null ? '' : r[i]);
      /* A <w:tc> must contain at least one <w:p> — an empty cell is an empty
         paragraph, not nothing. */
      const inner = paras.length ? paras.map(x => docxTrackedParagraphXml(x, state)).join('') : '<w:p/>';
      cells.push(`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${inner}</w:tc>`);
    }
    return `<w:tr>${cells.join('')}</w:tr>`;
  }).join('');
  return `<w:tbl>${pr}${grid}${body}</w:tbl>`;
}

/* HTML in, WordprocessingML body out. The export string is stripped of badges
   on the way in (docxRunsFromHtml does it), so a caller cannot forget. */
function docxTrackedXml(html, opts = {}){
  const state = {
    id: 1,
    author: opts.author || 'HaTi',
    /* Word wants a second-resolution timestamp with no milliseconds. */
    date: String(opts.date || new Date().toISOString()).replace(/\.\d+Z$/, 'Z'),
    comments: docxCommentsPrepare(opts.comments)
  };
  let count = 0;
  let xml = docxHtmlBlocks(html).map(b => {
    if(b.kind === 'table'){
      const rows = docxHtmlTableRows(b.html);
      /* A "table" with no rows we can read is not smuggled through as an
         empty <w:tbl>, which Word refuses to open — its wording goes out as
         ordinary paragraphs, which is what the writer did before. */
      if(rows.length) return _dxTableXml(rows, state);
      const flat = docxRunsFromHtml(b.html); count += flat.length;
      return flat.map(pp => docxTrackedParagraphXml(pp, state)).join('');
    }
    const paras = docxRunsFromHtml(b.html); count += paras.length;
    return paras.map(pp => docxTrackedParagraphXml(pp, state)).join('');
  }).join('');
  /* A reply is placed wherever its parent was placed; an unplaced comment
     is COUNTED and left out, never pinned to a guess. */
  for (const cm of state.comments){
    if (cm.placed || !cm.parent) continue;
    const par = state.comments.find(x => x.key === cm.parent);
    if (par && par.placed){
      /* The reply's range sits inside its parent's: rewrite the parent's
         end into parent-end + reply-start/end so Word threads them. */
      const endTag = `<w:commentRangeEnd w:id="${par.wid}"/><w:r><w:commentReference w:id="${par.wid}"/></w:r>`;
      const startTag = `<w:commentRangeStart w:id="${par.wid}"/>`;
      if (xml.includes(endTag) && xml.includes(startTag)){
        xml = xml.replace(startTag, startTag + `<w:commentRangeStart w:id="${cm.wid}"/>`)
          .replace(endTag, endTag + `<w:commentRangeEnd w:id="${cm.wid}"/><w:r><w:commentReference w:id="${cm.wid}"/></w:r>`);
        cm.placed = true;
      }
    }
  }
  const placed = state.comments.filter(x => x.placed);
  return { xml, paragraphs: count,
    tracked: { ins: (xml.match(/<w:ins /g) || []).length,
               del: (xml.match(/<w:del /g) || []).length },
    comments: { placed, left: state.comments.length - placed.length } };
}
/* What the caller hands in, made safe: a Word id per comment, a parent by
   key, dates to the second, text bounded. */
function docxCommentsPrepare(list){
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  list.forEach((cm, i) => {
    if (!cm) return;
    const key = String(cm.key != null ? cm.key : i);
    out.push({ key, wid: i, author: String(cm.author || 'HaTi').slice(0, 120),
      date: String(cm.date || new Date().toISOString()).replace(/\.\d+Z$/, 'Z'),
      text: String(cm.text || '').slice(0, 4000), quote: String(cm.quote || ''),
      parent: cm.replyTo != null ? String(cm.replyTo) : null, done: !!cm.done, placed: false });
  });
  return out;
}
/* ---- word/comments.xml AND word/commentsExtended.xml ----
   The comment's words, author and date live in comments.xml; that a comment
   is a reply (paraIdParent) or resolved (done) lives in commentsExtended.xml,
   keyed on the paragraph id each comment's paragraph carries. Both are
   ordinary Word since 2013. */
const DOCX_NS_W14 = 'xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"';
const DOCX_NS_W15 = 'xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const _dxParaId = i => ('1A' + (0x100000 + i).toString(16).toUpperCase()).slice(0, 8).padEnd(8, '0');
function docxCommentsXml(placed){
  const initials = a => String(a || '').split(/\s+/).map(w => w[0] || '').join('').slice(0, 3).toUpperCase();
  const body = placed.map(cm => `<w:comment w:id="${cm.wid}" w:author="${_dxX(cm.author)}" w:date="${_dxX(cm.date)}" w:initials="${_dxX(initials(cm.author))}">`
    + `<w:p w14:paraId="${_dxParaId(cm.wid)}"><w:r><w:t xml:space="preserve">${_dxX(cm.text)}</w:t></w:r></w:p></w:comment>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:comments ${DOCX_NS} ${DOCX_NS_W14}>${body}</w:comments>`;
}
function docxCommentsExtendedXml(placed){
  const byKey = new Map(placed.map(cm => [cm.key, cm]));
  const body = placed.map(cm => {
    const par = cm.parent ? byKey.get(cm.parent) : null;
    return `<w15:commentEx w15:paraId="${_dxParaId(cm.wid)}"${par ? ` w15:paraIdParent="${_dxParaId(par.wid)}"` : ''}${cm.done ? ' w15:done="1"' : ''}/>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w15:commentsEx ${DOCX_NS_W15}>${body}</w15:commentsEx>`;
}

const DOCX_SECT = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
  + '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>';
const DOCX_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

function docxDocumentXml(html, opts = {}){
  const built = docxTrackedXml(html, opts);
  return { ...built,
    document: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
      + `<w:document ${DOCX_NS}><w:body>${built.xml}${DOCX_SECT}</w:body></w:document>` };
}

/* ---- THE PAPER'S OWN STYLES (4 Oct 2026, f492) ----
   The lines the paper draws around the agreement (see docxRunsFromHtml) wear
   these, and both readers leave a paragraph in any of them out of the
   wording (docxIsPaperPara). Each NAME is written so that Word, re-deriving
   an ID from it on save, derives the same ID. They look like what they are on
   the paper: a plain line, a title the size of the paper's own, and a ruled
   line with room above it to sign on — the rule drawn as the paragraph's top
   border across half the page, as the paper draws one per party. `next` is
   Normal, so a line typed after one of them in Word is ordinary wording. */
const DOCX_PAPER_STYLES = '<w:style w:type="paragraph" w:customStyle="1" w:styleId="HatiPaper"><w:name w:val="Hati Paper"/>'
  + '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/></w:style>'
  + '<w:style w:type="paragraph" w:customStyle="1" w:styleId="HatiPaperTitle"><w:name w:val="Hati Paper Title"/>'
  + '<w:basedOn w:val="HatiPaper"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/></w:pPr>'
  + '<w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:customStyle="1" w:styleId="HatiPaperSign"><w:name w:val="Hati Paper Sign"/>'
  + '<w:basedOn w:val="HatiPaper"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:keepLines/>'
  + '<w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr>'
  + `<w:spacing w:before="720" w:after="0"/><w:ind w:right="${Math.round((11906 - 1134 - 1134) / 2)}"/></w:pPr></w:style>`;
/* THE WORD FILE IS SET IN ARIAL (Young, 6 Oct 2026): a file that leaves the
   building names a face every Windows and Mac already has, and the closest
   common one to the paper's Clean Sans — Word never swaps in a stand-in. */
const DOCX_STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${DOCX_NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>
${[1,2,3,4,5,6].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="${360 - n*40}" w:after="120"/><w:outlineLvl w:val="${n-1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${30 - n*2}"/></w:rPr></w:style>`).join('')}
${DOCX_PAPER_STYLES}
</w:styles>`;

/* A real numbering definition, shipped with the file. Without it a <w:numPr>
   points at nothing and Word renders the list as flat indented paragraphs —
   which is the exact flattening this export exists to prevent. */
const DOCX_NUMBERING = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering ${DOCX_NS}>
<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>
${[0,1,2].map(l => `<w:lvl w:ilvl="${l}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${['','o','\u25AA'][l] || '\u2022'}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720*(l+1)}" w:hanging="360"/></w:pPr></w:lvl>`).join('')}
</w:abstractNum>
<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="multilevel"/>
${[0,1,2].map(l => `<w:lvl w:ilvl="${l}"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%${l+1}."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720*(l+1)}" w:hanging="360"/></w:pPr></w:lvl>`).join('')}
</w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

const DOCX_CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
</Types>`;
const DOCX_ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
const DOCX_DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
</Relationships>`;

/* ---- the ZIP, written the way this module already reads one ----
   STORED, not deflated. A CompressionStream is available in both runtimes but
   is async and would make every caller of this async for no gain a reader can
   see: a contract is tens of kilobytes, and Word opens a stored archive exactly
   as happily as a deflated one. The reader above (zipEntries) parses what this
   writes, which is what keeps a round trip honest. */
const _dxCrcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++){
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function docxCrc32(bytes){
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = _dxCrcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function docxZip(files){
  const enc = new TextEncoder();
  const parts = [], dir = [];
  let offset = 0;
  const u8 = n => [n & 0xFF];
  const u16 = n => [n & 0xFF, (n >>> 8) & 0xFF];
  const u32 = n => [n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF, (n >>> 24) & 0xFF];
  for (const f of files){
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = docxCrc32(data);
    /* No timestamps: a deterministic archive is one a test can hash, and a
       .docx carries its own dates inside the parts that need them. */
    const local = [...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length),
      ...u16(name.length), ...u16(0)];
    parts.push(new Uint8Array(local), name, data);
    dir.push({ name, crc, size: data.length, offset });
    offset += local.length + name.length + data.length;
  }
  const cd = [];
  for (const e of dir){
    cd.push(...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0), ...u32(e.crc), ...u32(e.size), ...u32(e.size),
      ...u16(e.name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
      ...u32(0), ...u32(e.offset));
    for (const b of e.name) cd.push(b);
  }
  cd.push(...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(dir.length), ...u16(dir.length),
    ...u32(cd.length), ...u32(offset), ...u16(0));
  parts.push(new Uint8Array(cd));
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts){ out.set(p, at); at += p.length; }
  void u8;
  return out;
}

/* ---------- THE MARGIN, READ TOO ----------
   A .docx keeps its comments in word/comments.xml, a part docxExtract never
   opens — which is how a returned file's margin notes ("we can accept this
   only if clause 12 changes") used to vanish on import. Each comment carries
   its author and its text here; WHERE it pointed lives in word/document.xml
   as a commentRangeStart/End pair (or, for a comment pinned to a point, a
   bare commentReference inside a paragraph). The quote — the wording the
   comment was anchored to — is what lets a caller pin the note to a clause. */
function _docxTRuns(xml){
  const parts = [];
  String(xml || '').replace(/<w:(?:t|delText)(?:\s[^>]*)?>([\s\S]*?)<\/w:(?:t|delText)>/g,
    (m, t) => { parts.push(decodeXmlEntities(t)); return m; });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
function docxCommentQuote(docXml, id){
  if (!docXml || id == null || id === '') return '';
  const start = docXml.indexOf(`<w:commentRangeStart w:id="${id}"`);
  const end = docXml.indexOf(`<w:commentRangeEnd w:id="${id}"`);
  let span = '';
  if (start !== -1 && end !== -1 && end > start) span = docXml.slice(start, end);
  else {
    /* pinned to a point, not a range: the paragraph it sits in is the context */
    const ref = docXml.indexOf(`<w:commentReference w:id="${id}"`);
    if (ref === -1) return '';
    const s = Math.max(docXml.lastIndexOf('<w:p ', ref), docXml.lastIndexOf('<w:p>', ref));
    const e = docXml.indexOf('</w:p>', ref);
    if (s === -1 || e === -1) return '';
    span = docXml.slice(s, e);
  }
  return _docxTRuns(span).slice(0, 400);
}
async function docxComments(bytes){
  let entries;
  try{ entries = zipEntries(bytes); }catch(_){ globalThis.hatiQuiet?.('docx:docxComments', _); return []; }
  /* The same decode docxExtract trusts: stored entries read in place,
     deflated ones inflate — and any part that will not read cleanly reads as
     absent, because a damaged margin must never take the import down with it. */
  const readPart = async name => {
    const e = entries.find(x => x.name === name);
    if (!e) return '';
    try{
      let raw;
      if (e.method === 0) raw = zipEntryBytes(bytes, e);
      else if (e.method === 8) raw = await inflateRawBytes(zipEntryBytes(bytes, e));
      else return '';
      return new TextDecoder().decode(raw);
    }catch(_){ globalThis.hatiQuiet?.('docx:readPart', _); return ''; }
  };
  const xml = await readPart('word/comments.xml');
  if (!xml) return [];
  const doc = await readPart('word/document.xml');
  const out = [];
  const re = /<w:comment\b([^>]*)>([\s\S]*?)<\/w:comment>/g;
  let m;
  while ((m = re.exec(xml))){
    const attrs = m[1] || '';
    const id = (attrs.match(/w:id="([^"]*)"/) || [])[1] || '';
    const author = decodeXmlEntities((attrs.match(/w:author="([^"]*)"/) || [])[1] || '').trim();
    const date = (attrs.match(/w:date="([^"]*)"/) || [])[1] || '';
    const text = _docxTRuns(m[2]);
    if (!text) continue;
    out.push({ id, author, date, text, quote: docxCommentQuote(doc, id) });
  }
  return out;
}

/* ---- A REAL WORD HEADER AND FOOTER (contract look round 2, 24 Nov 2026) ----
   The look's header line and its page numbers travel as Word's own header and footer parts, the number as Word's PAGE
   and NUMPAGES fields, so Word counts the pages itself. `hf` = { head: {text, al}, foot: {text}, num: {al, words} }:
   `num.words` is the reader's own words with \u0001 for the page and \u0002 for the count ("Page \u0001 of \u0002");
   `num.al` null puts the number at the end of the footer line, as the paper does when no place is set. Never the
   wording: these are parts of their own. No `hf` = no part, the file byte-identical to what it was. */
/* THE BRAND KIT'S FACES IN THE WORD FILE (contract look round 4): the face is NAMED, as Word files do; a Word without
   it installed falls back to one of its own, which the page's row says. `fonts` = { body, title } face names; none =
   the styles byte-identical to what they were. */
function docxStylesWithFonts(fonts){
  if(!fonts || (!fonts.body && !fonts.title)) return DOCX_STYLES;
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[ch]));
  const rf = f => `<w:rFonts w:ascii="${esc(f)}" w:hAnsi="${esc(f)}" w:cs="${esc(f)}"/>`;
  let st = DOCX_STYLES;
  if(fonts.body) st = st.replace('<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>', rf(fonts.body));
  if(fonts.title) st = st.replace(/(<w:style w:type="paragraph"[^>]*w:styleId="(?:Heading[1-6]|HatiPaperTitle)"[^>]*>[\s\S]*?<w:rPr>)/g, '$1' + rf(fonts.title));
  return st;
}
const DOCX_HF_JC = { left: 'left', center: 'center', right: 'right' };
function docxHeadFootXml(hf){
  if(!hf) return null;
  const esc = t => String(t).replace(/[&<>]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[ch]));
  const run = t => t ? `<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>` : '';
  const fld = f => `<w:fldSimple w:instr=" ${f} "><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  const para = (al, inner) => `<w:p><w:pPr><w:jc w:val="${DOCX_HF_JC[al] || 'center'}"/></w:pPr>${inner}</w:p>`;
  /* a cover that is not counted: Word starts at 0 on the cover (pgNumType) and hides its foot (titlePg), and the
     count is NUMPAGES less one, a formula field around the NUMPAGES field */
  const less = !!(hf.cover && !hf.cover.counts);
  const fc = t => `<w:r><w:fldChar w:fldCharType="${t}"/></w:r>`, it = t => `<w:r><w:instrText xml:space="preserve">${t}</w:instrText></w:r>`;
  const total = less ? fc('begin') + it(' = ') + fc('begin') + it(' NUMPAGES ') + fc('separate') + run('2') + fc('end') + it(' - 1 ') + fc('separate') + run('1') + fc('end') : fld('NUMPAGES');
  const numRuns = w => String(w || '').split(/(\u0001|\u0002)/).map(x => x === '\u0001' ? fld('PAGE') : x === '\u0002' ? total : run(x)).join('');
  const head = hf.head && hf.head.text ? para(hf.head.al, run(hf.head.text)) : '';
  const ft = hf.foot && hf.foot.text ? String(hf.foot.text) : '';
  const num = hf.num && hf.num.words ? hf.num : null;
  let foot = '';
  if(num && !num.al) foot = para('center', run(ft ? ft + ' · ' : '') + numRuns(num.words));
  else foot = (ft ? para('center', run(ft)) : '') + (num ? para(num.al, numRuns(num.words)) : '');
  const NS = `${DOCX_NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"`;
  return {
    header: head ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${head}</w:hdr>` : null,
    footer: foot ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${foot}</w:ftr>` : null,
    sect: hf.cover ? (less ? '<w:pgNumType w:start="0"/><w:titlePg/>' : '<w:titlePg/>') : '' };
}

/* The export, end to end: redline HTML in, .docx bytes out.
   Returns the counts as well as the bytes so a caller can say on the record
   what went — "12 insertions and 5 deletions, as tracked changes" — rather than
   handing over a file and hoping. */
function docxExportTracked(html, opts = {}){
  const built = docxDocumentXml(html, opts);
  const placed = (built.comments && built.comments.placed) || [];
  const hfx = docxHeadFootXml(opts.headFoot);
  /* WITH NO COMMENTS THE FILE IS BYTE-IDENTICAL TO WHAT IT WAS: the two extra
     parts, their content types and their relationships are written only
     where there is a comment to carry. */
  const types = placed.length
    ? DOCX_CONTENT_TYPES.replace('</Types>',
      '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>'
      + '<Override PartName="/word/commentsExtended.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml"/></Types>')
    : DOCX_CONTENT_TYPES;
  const rels = placed.length
    ? DOCX_DOC_RELS.replace('</Relationships>',
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>'
      + '<Relationship Id="rId4" Type="http://schemas.microsoft.com/office/2011/relationships/commentsExtended" Target="commentsExtended.xml"/></Relationships>')
    : DOCX_DOC_RELS;
  let typesHf = types, relsHf = rels, docHf = built.document;
  if (hfx && hfx.sect) docHf = docHf.replace(/<\/w:sectPr>(?![\s\S]*<\/w:sectPr>)/, hfx.sect + '</w:sectPr>');
  if (hfx && (hfx.header || hfx.footer)){
    let refs = '';
    if (hfx.header){
      typesHf = typesHf.replace('</Types>', '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
      relsHf = relsHf.replace('</Relationships>', '<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>');
      refs += '<w:headerReference w:type="default" r:id="rId5"/>';
    }
    if (hfx.footer){
      typesHf = typesHf.replace('</Types>', '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
      relsHf = relsHf.replace('</Relationships>', '<Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>');
      refs += '<w:footerReference w:type="default" r:id="rId6"/>';
    }
    docHf = docHf.replace(`<w:document ${DOCX_NS}>`, `<w:document ${DOCX_NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`)
      .replace(/<w:sectPr>(?![\s\S]*<w:sectPr>)/, '<w:sectPr>' + refs);
  }
  const parts = [
    { name: '[Content_Types].xml', data: typesHf },
    { name: '_rels/.rels', data: DOCX_ROOT_RELS },
    { name: 'word/document.xml', data: docHf },
    { name: 'word/_rels/document.xml.rels', data: relsHf },
    { name: 'word/styles.xml', data: docxStylesWithFonts(opts.fonts) },
    { name: 'word/numbering.xml', data: DOCX_NUMBERING },
  ];
  if (placed.length){
    parts.push({ name: 'word/comments.xml', data: docxCommentsXml(placed) });
    parts.push({ name: 'word/commentsExtended.xml', data: docxCommentsExtendedXml(placed) });
  }
  if (hfx && hfx.header) parts.push({ name: 'word/header1.xml', data: hfx.header });
  if (hfx && hfx.footer) parts.push({ name: 'word/footer1.xml', data: hfx.footer });
  const bytes = docxZip(parts);
  return { bytes, xml: docHf, header: (hfx && hfx.header) || null, footer: (hfx && hfx.footer) || null, paragraphs: built.paragraphs, tracked: built.tracked,
    comments: { placed: placed.length, left: (built.comments && built.comments.left) || 0 } };
}

if(typeof window!=='undefined') Object.assign(window,{docxStyledIsWording,docxStyleTable,docxStyleChain,docxAbsOf,docxLevelForStyle,DOCX_MIME,isWordDoc,docxExtract,docxExtractRich,docxXmlToRich,docxXmlToText,docxNumbering,docxNumberWalker,docxStartOverrides,docxHeadingStyles,docxStyleNums,docxTopBlocks,docxRunsHtml,docxTableHtml,docxNumFormat,docxBulletMark,docxHtmlBlocks,docxHtmlTableRows,docxReadParts,DOCX_PARTS,docLineKind,docClausePrefix,
  docTextIsRunOn,docBreakRunOn,docBlocksFromText,docRichFromText,docLineWraps,DOC_FURNITURE,DOC_BULLET,DOC_LABEL,DOC_NUMBERED,
  docxStripUiBadges,docxRunsFromHtml,docxTrackedXml,docxDocumentXml,docxExportTracked,docxHeadFootXml,docxStylesWithFonts,docxZip,docxCrc32,
  docxComments,docxCommentQuote,docxCommentsXml,docxCommentsExtendedXml,docxCommentsPrepare,
  DOCX_UI_CLASSES,DOCX_UI_ID,
  docxLayoutOf,docxBandText,docxReadLayout,docxTwipsPx,DOCX_LAYOUT_CAP_KB});
if(typeof module!=='undefined'&&module.exports) module.exports={docxStyledIsWording,docxStyleTable,docxStyleChain,docxAbsOf,docxLevelForStyle,DOCX_HEAD_MAX_WORDS,DOCX_HEAD_PUNCT_MIN,zipEntries,zipEntryBytes,inflateRawBytes,decodeXmlEntities,docxXmlToText,docxXmlToRich,docxExtract,docxExtractRich,docxNumbering,docxNumberWalker,docxStartOverrides,docxHeadingStyles,docxStyleNums,docxTopBlocks,docxRunsHtml,docxTableHtml,docxNumFormat,docxBulletMark,docxHtmlBlocks,docxHtmlTableRows,docxReadParts,DOCX_PARTS,docLineKind,docClausePrefix,
  docTextIsRunOn,docBreakRunOn,docBlocksFromText,docRichFromText,docLineWraps,
  docxStripUiBadges,docxRunsFromHtml,docxTrackedXml,docxDocumentXml,docxExportTracked,docxHeadFootXml,docxStylesWithFonts,docxZip,docxCrc32,
  docxComments,docxCommentQuote,docxCommentsXml,docxCommentsExtendedXml,docxCommentsPrepare,
  DOCX_UI_CLASSES,DOCX_UI_ID,
  docxLayoutOf,docxBandText,docxReadLayout,docxTwipsPx,DOCX_LAYOUT_CAP_KB};
