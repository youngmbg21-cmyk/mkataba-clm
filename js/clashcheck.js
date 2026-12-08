/* ============================================================
   WORDING THAT CONTRADICTS ITSELF — READ, NEVER GUESSED (user testing, 2 Dec 2026, Test B: "the same library clause
   landed in three sections", "three different names were used for the same party", "clashing clauses weren't caught")
   ============================================================
   ONE reader, no model, for the Builder's publish check (tbOpenItems) and the Send screen's checks (contractReadiness).
   Each finding names the sections it reads, so the reader can go straight to them. It writes nothing.
     dup      one topic written in more than one section (payment three times, governing law twice)
     conv     one section rules out ending for convenience and another allows it
     law      two different laws named as the governing law
     dispute  a dispute clause that leaves the forum open ("courts (or arbitration)")
     names    the parties are defined by one name ("the Customer") and called by another (Supplier, buyer, seller)
     company  a company's own name written into a template (a counterparty belongs in a blank)
   A section is { head, text, k? }. The words of each finding are said by the host (i18t keys clash_*).
   ============================================================ */
const CLASH_ROLE_WORDS = ['Supplier', 'Buyer', 'Seller', 'Customer', 'Client', 'Vendor', 'Purchaser', 'Provider', 'Service Provider',
  'Contractor', 'Licensor', 'Licensee', 'Lessor', 'Lessee', 'Landlord', 'Tenant', 'Distributor', 'Operator', 'Pool Operator',
  'Manufacturer', 'Carrier', 'Consultant', 'Agency', 'Agent', 'Brand Owner', 'Co-Packer', 'Employer', 'Employee'];
const CLASH_COMPANY_RE = /\b((?:[A-Z][\w&'\-]*\.?\s+){0,4}[A-Z][\w&'\-]*)\s+(AB|A\/S|ApS|AS|ASA|Oy|Oyj|GmbH|AG|Ltd\.?|Limited|LLC|LLP|Inc\.?|plc|PLC|BV|B\.V\.|NV|S\.A\.)(?=$|[\s,;:.)"”'])/g;
const _clashFold = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const _clashTopicOf = head => {
  const KINDS = (typeof window !== 'undefined' && window.CLAUSE_KINDS) || null; const h = String(head || '').trim();
  if (!KINDS || !h) return null;
  for (const t of KINDS) if ((t.head && t.head.test(h)) || t.re.test(h)) return t;
  return null;
};
/* a heading's words as a set (numbers, small words and plural s left out): "Payment Terms" = "payment term" */
const _CLASH_SMALL = new Set(['of', 'the', 'and', 'for', 'to', 'in', 'on', 'a', 'an', 'or', 'och', 'av', 'för', 'om']);
const _clashHeadWords = head => [...new Set(String(head || '').toLowerCase().replace(/^\s*(?:article|section|clause|artikel)\s+[ivxlc\d]+\.?\s*/i, '')
  .split(/[^a-z0-9åäöéü]+/).filter(w => w && !/^\d+$/.test(w) && !_CLASH_SMALL.has(w)).map(w => w.length > 3 ? w.replace(/s$/, '') : w))].sort().join(' ');
/* a section's wording as one clause landed twice would read: '' when there is too little to tell */
const _clashSameText = text => { const t = String(text || '').toLowerCase().replace(/[^a-z0-9åäö]+/g, ' ').trim(); return t.length >= 40 ? t : ''; };
/* the names the paper defines for its parties: (the "Customer"), ("Pool Operator"), hereinafter "the Seller" */
function clashDefinedNames(text){
  const out = [], t = _clashFold(text);
  const re = /\(\s*(?:hereinafter\s+)?(?:(?:referred\s+to|called|known)\s+as\s+)?(?:the\s+)?["“'‘]([A-Z][A-Za-z\- ]{1,30}?)["”'’]\s*\)|hereinafter\s+(?:referred\s+to\s+as\s+|called\s+)?(?:the\s+)?["“'‘]([A-Z][A-Za-z\- ]{1,30}?)["”'’]/g;
  for (let m; (m = re.exec(t));){ const n = (m[1] || m[2] || '').trim(); if (n && !out.includes(n)) out.push(n); }
  return out;
}
/* THE PARTIES' NAMES, NEVER ANY OTHER DEFINED TERM (owner, 3 Dec 2026, MK-527 fix 7: the check said "The parties are
   defined as 'Season Fee'"): of the paper's defined terms, only those that are a party's role word ("Customer",
   "Service Provider", "Pool Operator") */
const _clashRoleFold = w => String(w || '').toLowerCase().replace(/\s+/g, ' ').trim();
function clashPartyNames(text){
  const roles = CLASH_ROLE_WORDS.map(_clashRoleFold);
  return clashDefinedNames(text).filter(n => { const f = _clashRoleFold(n); return roles.some(r => f === r || f.endsWith(' ' + r)); });
}
/* the two sides of the money, for a paper that defines no party at all: two words for the same side is one party called
   two names (Customer and Buyer) */
const CLASH_PAYER_WORDS = ['Customer', 'Buyer', 'Client', 'Purchaser'];
const CLASH_PAYEE_WORDS = ['Supplier', 'Seller', 'Vendor', 'Service Provider', 'Provider', 'Contractor'];
/* plain text into sections, for a paper that has no outline of its own: a numbered or capitalised heading line starts one */
function clashSectionsOfText(text){
  const lines = String(text || '').split(/\n+/), out = [];
  let cur = { head: '', text: '' };
  const HEAD = /^\s*(?:(?:\d+(?:\.\d+)*\.?|article\s+[ivxlc\d]+\.?|section\s+\d+\.?|clause\s+\d+\.?)\s+[A-Z][^.]{1,80}|[A-Z][A-Z &,\-]{3,70})\s*$/;
  for (const ln of lines){
    const l = ln.trim(); if (!l) continue;
    /* THE NUMBER IS KEPT BESIDE THE HEADING (fresh-eyes check, 3 Dec 2026: the heading lost its "1." / "Article I" here,
       so the skipped-numbers check never fired on a contract): the heading reads as words, the number rides in num */
    if (HEAD.test(l) && l.length <= 90){ if (cur.head || cur.text) out.push(cur);
      const num = (/^\s*(?:\d+(?:\.\d+)*\.?|article\s+[ivxlc\d]+\.?|section\s+\d+\.?|clause\s+\d+\.?)(?=\s)/i.exec(l) || [''])[0].trim();
      cur = { head: l.replace(/^\s*(?:\d+(?:\.\d+)*\.?|article\s+[ivxlc\d]+\.?|section\s+\d+\.?|clause\s+\d+\.?)\s+/i, ''), text: '' };
      if (num) cur.num = num; }
    else cur.text += (cur.text ? ' ' : '') + l;
  }
  if (cur.head || cur.text) out.push(cur);
  return out;
}
function wordingClashes(sections, opts){
  const o = opts || {}, S = (Array.isArray(sections) ? sections : []).map(x => ({ head: String((x && x.head) || ''), text: _clashFold(x && x.text), k: x && x.k, num: String((x && x.num) || '') }))
    .filter(x => x.head || x.text);
  const out = [];
  /* one topic, many sections — named by the topic and the headings.
     ONE TOPIC IS THE SAME TOPIC, NEVER A NEIGHBOUR (fresh-eyes check, 3 Dec 2026: Price + Payment, Limitation of Liability
     + Indemnification, Governing Law + Dispute Resolution — the usual pairs of every contract — were each said "written
     in more than one section"): two sections of one kind are one topic written twice only where their headings say the
     same words (two "Termination" sections) or their wording is the same clause landed twice */
  const byTopic = new Map(), groups = [];
  S.forEach(x => { const t = _clashTopicOf(x.head); if (!t) return;
    const key = t.category + '|' + _clashHeadWords(x.head), same = _clashSameText(x.text);
    let L = byTopic.get(key);
    if (!L && same) L = groups.find(G => G.topic === t.category && G.some(y => _clashSameText(y.text) === same));
    if (!L){ L = []; L.topic = t.category; groups.push(L); }
    if (!byTopic.has(key)) byTopic.set(key, L);
    L.push(x); });
  for (const L of groups) if (L.length > 1) out.push({ kind: 'dup', topic: L.topic, heads: L.map(x => x.head), k: L[1].k });
  /* ending for convenience: ruled out in one, allowed in another */
  const NO_CONV = /\b(?:no|neither|not|nor|without)\b[^.]{0,60}\bterminat\w*\b[^.]{0,40}\bconvenience\b|\bterminat\w*\b[^.]{0,30}\bfor convenience\b[^.]{0,30}\b(?:is|are|shall be)\s+(?:not|excluded)/i;
  const YES_CONV = /\bmay\s+terminate\b[^.]{0,80}\b(?:for convenience|without cause|for any reason)\b/i;
  const no = S.find(x => NO_CONV.test(x.text)), yes = S.find(x => x !== no && YES_CONV.test(x.text) && !NO_CONV.test(x.text));
  if (no && yes) out.push({ kind: 'conv', a: no.head, b: yes.head, k: yes.k });
  /* two governing laws */
  const laws = [];
  S.forEach(x => { const re = /\bgoverned by (?:and construed in accordance with )?the laws? of (?:the )?([A-Z][A-Za-z ]{2,30}?)(?=[,.;]|\s+and\b|$)/g;
    for (let m; (m = re.exec(x.text));){ const n = m[1].trim(); if (!laws.some(l => l.name.toLowerCase() === n.toLowerCase())) laws.push({ name: n, head: x.head, k: x.k }); } });
  if (laws.length > 1) out.push({ kind: 'law', laws: laws.map(l => l.name), k: laws[1].k });
  /* a forum left open */
  S.forEach(x => { const m = /\bcourts?\s*\(?\s*(?:or|\/)\s*arbitration\)?|\barbitration\s*\(?\s*(?:or|\/)\s*(?:the\s+)?courts?\)?|\[\s*courts?\s*\/\s*arbitration\s*\]/i.exec(x.text);
    if (m) out.push({ kind: 'dispute', head: x.head, words: m[0], k: x.k }); });
  /* the parties called by names the paper does not define */
  const defined = o.defined || clashPartyNames(S.map(x => x.text).join(' '));
  /* NO PARTY DEFINED, STILL TWO NAMES FOR ONE PARTY (MK-527 fix 7: "The Buyer" in a Customer/Supplier contract went
     unflagged): two words for the same side of the money, each used as "the …", are said */
  if (!defined.length){
    /* a party word NAMES a party only capitalised: "the customer service desk", "the client portal" are plain words
       (Deep Check, 5 Dec 2026) */
    const asName = w => new RegExp('\\b[Tt]he\\s+' + w + '\\b');
    const usedOf = list => list.filter(w => S.some(x => asName(w).test(x.text)))
      .filter((w, i, a) => !a.some(v => v !== w && v.toLowerCase().endsWith(' ' + w.toLowerCase())));
    for (const side of [CLASH_PAYER_WORDS, CLASH_PAYEE_WORDS]){
      const u = usedOf(side);
      if (u.length > 1){ const at = S.find(x => asName(u[1]).test(x.text));
        out.push({ kind: 'mixed', used: u, k: at ? at.k : undefined }); }
    }
  }
  if (defined.length){
    const d = new Set(defined.map(n => n.toLowerCase()));
    const used = [];
    S.forEach(x => CLASH_ROLE_WORDS.forEach(w => { if (d.has(w.toLowerCase()) || used.some(u => u.word === w)) return;
      if (defined.some(n => n.toLowerCase().includes(w.toLowerCase()))) return;
      if (new RegExp('\\b(?:the\\s+)' + w.replace(/[-]/g, '\\-') + '\\b', 'i').test(x.text)) used.push({ word: w, head: x.head, k: x.k }); }));
    if (used.length) out.push({ kind: 'names', defined, used: used.map(u => u.word), k: used[0].k });
  }
  /* AN ANNEX NAMED BUT NOT THERE (brief 2 Dec 2026, Part C 3: "annexes referred to but not present"): wording that points
     at Annexure A, Schedule 2, Appendix B or Bilaga 1 while no section of the paper is headed by it */
  const ANNEX = /\b(annex(?:ure)?|schedule|appendix|exhibit|bilaga)\s+([A-Z]|\d{1,2}|[IVX]{1,4})\b/gi;
  const heads = S.map(x => x.head.toLowerCase());
  const named = [];
  S.forEach(x => { ANNEX.lastIndex = 0; for (let m; (m = ANNEX.exec(x.text));){ const label = (m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2]);
    if (named.some(n => n.label.toLowerCase() === label.toLowerCase())) continue;
    const there = heads.some(h => h.startsWith(label.toLowerCase()) || h.includes(label.toLowerCase()));
    if (!there) named.push({ label, head: x.head, k: x.k }); } });
  named.forEach(a => out.push({ kind: 'annex', label: a.label, head: a.head, k: a.k }));
  /* NUMBERED ARTICLES THAT SKIP (brief 2 Dec 2026, bug 16: "articles VI–IX are missing"): headings numbered Article I, II…
     or 1., 2., … whose run leaves a gap; the missing numbers are named */
  const ROM = { i: 1, v: 5, x: 10, l: 50, c: 100 };
  const romanOf = r => { let n = 0, prev = 0; for (const ch of String(r).toLowerCase().split('').reverse()){ const v = ROM[ch]; if (!v) return 0; n += v < prev ? -v : v; prev = Math.max(prev, v); } return n; };
  const toRoman = n => { const T = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let o2 = ''; for (const [v, r] of T) while (n >= v){ o2 += r; n -= v; } return o2; };
  const nums = []; let roman = false;
  S.forEach(x => { const h = x.num ? x.num + ' ' + x.head : x.head;
    const m = /^\s*(?:article|art\.?|section|clause|artikel)\s+([ivxlc]+|\d{1,3})\b/i.exec(h) || /^\s*(\d{1,3})\.?\s+[A-Za-z]/.exec(h);
    if (!m) return; const raw = m[1]; const n = /^\d+$/.test(raw) ? Number(raw) : romanOf(raw); if (!n) return; if (!/^\d+$/.test(raw)) roman = true; nums.push({ n, k: x.k, head: x.head }); });
  if (nums.length >= 3){
    const have = new Set(nums.map(x => x.n)), hi = Math.max(...have), miss = [];
    for (let i = 1; i < hi; i++) if (!have.has(i)) miss.push(roman ? toRoman(i) : String(i));
    if (miss.length) out.push({ kind: 'gap', missing: miss, k: nums[0].k });
  }
  /* A CURRENCY THAT IS NOT THE COMPANY'S (bug 16: "the insurance amount is in $" in a SEK company), a template only */
  if (o.template && o.currency){
    const home = String(o.currency).toUpperCase(), seen = [];
    const SIGNS = { '$': 'USD', '€': 'EUR', '£': 'GBP' };
    S.forEach(x => { const re = /(?:^|[\s(])([$€£])\s?\d|\b(USD|EUR|GBP|KES|SEK|NOK|DKK|ZAR|UGX|TZS)\b/g;
      for (let m; (m = re.exec(x.text));){ const cur = m[1] ? SIGNS[m[1]] : m[2]; if (cur && cur !== home && !seen.some(s2 => s2.cur === cur)) seen.push({ cur, sign: m[1] || m[2], head: x.head, k: x.k }); } });
    seen.forEach(c => out.push({ kind: 'cur', sign: c.sign, cur: c.cur, home, head: c.head, k: c.k }));
  }
  /* a company's own name in a template — our own entity excepted */
  if (o.template){
    const ours = new Set((o.ours || []).map(n => String(n || '').trim().toLowerCase()).filter(Boolean));
    const seen = [];
    S.forEach(x => { CLASH_COMPANY_RE.lastIndex = 0; for (let m; (m = CLASH_COMPANY_RE.exec(x.text));){
      const name = (m[1] + ' ' + m[2]).replace(/\s+/g, ' ').trim();
      if (ours.has(name.toLowerCase()) || [...ours].some(n => n && name.toLowerCase().startsWith(n))) continue;
      if (!seen.some(s => s.name === name)) seen.push({ name, head: x.head, k: x.k }); } });
    seen.forEach(s => out.push({ kind: 'company', name: s.name, head: s.head, k: s.k }));
  }
  return out;
}
/* the sentence a finding says, in the reader's language (the host's i18t) */
function clashSay(f){
  const T = (k, o) => (typeof i18t === 'function') ? i18t(k, o) : k;
  const list = a => (a || []).map(x => '“' + x + '”').join(', ');
  if (f.kind === 'dup') return T('clash_dup', { topic: f.topic, heads: list(f.heads) });
  if (f.kind === 'conv') return T('clash_conv', { a: f.a, b: f.b });
  if (f.kind === 'law') return T('clash_law', { laws: list(f.laws) });
  if (f.kind === 'dispute') return T('clash_dispute', { head: f.head, words: f.words });
  if (f.kind === 'names') return T('clash_names', { defined: list(f.defined), used: list(f.used) });
  if (f.kind === 'mixed') return T('clash_mixed', { used: list(f.used) });
  if (f.kind === 'company') return T('clash_company', { name: f.name, head: f.head });
  if (f.kind === 'annex') return T('clash_annex', { label: f.label, head: f.head });
  if (f.kind === 'gap') return T('clash_gap', { list: (f.missing || []).join(', ') });
  if (f.kind === 'cur') return T('clash_cur', { sign: f.sign, head: f.head, home: f.home });
  return '';
}
/* a contract's own wording, read the same way (the Send screen's checks) */
function wordingClashesOfContract(c){
  if (!c) return [];
  let text = '';
  try { text = (typeof docPlainText === 'function') ? docPlainText(c) : ((c.upload && c.upload.extractedText) || ''); } catch (_){ globalThis.hatiQuiet?.('clashcheck:wordingClashesOfContract', _); text = ''; }
  if (!String(text || '').trim()) return [];
  return wordingClashes(clashSectionsOfText(text)).filter(f => f.kind !== 'company');
}
const CLASH_API = { CLASH_ROLE_WORDS, CLASH_PAYER_WORDS, CLASH_PAYEE_WORDS, clashPartyNames, CLASH_COMPANY_RE, clashDefinedNames, clashSectionsOfText, wordingClashes, clashSay, wordingClashesOfContract };
if (typeof module !== 'undefined' && module.exports) module.exports = CLASH_API;
if (typeof window !== 'undefined') Object.assign(window, CLASH_API);
