// HaTi — template fields: the blanks in a template ARE the database.
//
// Globals are window-attached on purpose (single global scope; see core.js).
// Design note: DESIGN-template-fields.md.
//
// One field schema serves the twelve built-in Kenyan templates and a customer's
// own uploaded paper, so the wizard, the preview and bulk creation neither know
// nor care which kind they are looking at. Filling a contract in writes every
// value into c.metadata AND into the standard contract fields it maps to — the
// register, filters, folder routing and reports get structured data for free,
// with no separate data-entry step.

const TPL_FIELD_TYPES = [
  { k:'text',   get label(){ return i18t('tf_text'); } },
  { k:'party',  get label(){ return i18t('tf_party'); } },
  { k:'num',    get label(){ return i18t('tf_number'); } },
  { k:'date',   get label(){ return i18t('tf_date'); } },
  { k:'select', get label(){ return i18t('tf_choice_list'); } },
];
/* Which standard contract field a blank feeds. `maps` is what turns a blank
   into data rather than decoration. */
const TPL_MAPS = [
  { k:'',                 get label(){ return i18t('tf_nothing_extra'); } },
  /* OUR side of the agreement — see contractParty in js/core.js. It maps like
     any other fact, so a customer's own template can carry a "Which of our
     companies" blank and have it land on the record without a second mapping. */
  { k:'party',            get label(){ return i18t('tf_our_party'); } },
  { k:'counterparty',     get label(){ return i18t('me_counterparty'); } },
  { k:'value',            get label(){ return i18t('tf_contract_value'); } },
  { k:'expiry',           get label(){ return i18t('me_expiry_date'); } },
  { k:'effDate',          get label(){ return i18t('tf_effective_start'); } },
  { k:'contractType',     get label(){ return i18t('me_contract_type'); } },
  { k:'currency',         get label(){ return i18t('me_currency'); } },
  { k:'noticePeriodDays', get label(){ return i18t('tf_notice_days'); } },
  { k:'paymentTerms',     get label(){ return i18t('me_payment_terms'); } },
  { k:'governingLaw',     get label(){ return i18t('me_governing_law'); } },
  { k:'category',         get label(){ return i18t('me_category'); } },
  { k:'retentionPct',     get label(){ return i18t('me_retention_pct'); } },
  { k:'warrantyMonths',   get label(){ return i18t('me_warranty_months'); } },
  { k:'folder',           get label(){ return i18t('tf_value_stream_filing'); } },
];
const tplMapLabel = k => (TPL_MAPS.find(m=>m.k===k)||{}).label || '';

const tplKeyOk = k => /^[a-z][a-z0-9_]{0,31}$/.test(String(k||''));
/* Turn a human label into a placeholder key, uniquely within a field set. */
function tplKeyFrom(label, existing){
  let base=String(label||'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,28);
  if(!base||/^[0-9]/.test(base)) base='field_'+base;
  base=base.replace(/^_+/,'');
  const used=new Set((existing||[]).map(f=>f.key));
  let k=base, n=2;
  while(used.has(k)){ k=base.slice(0,28)+'_'+n; n++; }
  return k;
}
/* The unified accessor. Built-in and custom templates both answer this. */
function templateFields(t){
  if(!t) return [];
  if(Array.isArray(t.fields)) return t.fields;
  return [];
}
const templateBody = t => (t && (t.body!=null ? t.body : t.text)) || '';
/* A template's format — 'text' unless the record says otherwise. Never
   inferred from the content: an existing template is plain text and stays so
   until someone edits or re-pastes it. */
const templateFormat = t => (window.docFormat ? docFormat(t&&t.format) : 'text');

/* ---------- rendering ---------- */
const TPL_BLANK = '_____________';
/* Substitute {{key}} placeholders. An unfilled optional blank renders as a
   ruled line so the printed contract still reads as a contract with a gap. */
function fillTemplateBody(body, values, format){
  // Rich content substitutes through the DOM, on TEXT NODES ONLY. A plain
  // string replace over markup would let a value containing "<" become a tag,
  // which is both a corruption bug and an injection route.
  if(window.isRich && isRich(format)) return fillRichBody(body, values, TPL_BLANK);
  return String(body||'').replace(/\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*\}\}/g, (m,k)=>{
    const v=values&&values[k];
    return (v==null||v==='') ? TPL_BLANK : String(v);
  });
}
/* Which placeholders the body actually uses — so the editor can warn about a
   field with no blank, or a blank with no field. */
function bodyPlaceholders(body){
  const out=[]; const re=/\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*\}\}/g; let m;
  while((m=re.exec(String(body||'')))) if(!out.includes(m[1])) out.push(m[1]);
  return out;
}

/* ---------- auto-detect existing blanks on import ----------
   Real templates usually already mark their blanks: [SQUARE BRACKETS],
   {{curly}}, or a label followed by a run of underscores. Detection is pure
   regex, so it works in static mode with no key. */
function detectBlanks(text){
  const t=String(text||'');
  const found=[];              // {raw, label, index}
  const push=(raw,label,index)=>{ const l=String(label||'').trim(); if(l && l.length<=60) found.push({raw,label:l,index}); };
  let m;
  const square=/\[([A-Z][A-Z0-9 ,'./&()-]{1,58})\]/g;
  while((m=square.exec(t))) push(m[0], m[1], m.index);
  const curly=/\{\{\s*([a-zA-Z][a-zA-Z0-9_ ]{0,40})\s*\}\}/g;
  while((m=curly.exec(t))) push(m[0], m[1], m.index);
  // "Counterparty: ______" / "Date _________"
  const rule=/([A-Za-z][A-Za-z ()/&'-]{2,40}?)\s*[:\-]?\s*(_{4,})/g;
  while((m=rule.exec(t))) push(m[0], m[1], m.index);
  // de-duplicate by normalised label, keeping the first occurrence
  const seen=new Set(), out=[];
  for(const f of found){
    const key=f.label.toLowerCase().replace(/[^a-z0-9]+/g,'');
    if(!key||seen.has(key)) continue;
    seen.add(key); out.push(f);
  }
  return out;
}
/* Guess a sensible type and mapping from a blank's label — "Expiry date" is a
   date that feeds c.expiry, "Contract value (KES)" is a number that feeds
   c.value, and so on. */
function guessFieldShape(label){
  const l=String(label||'').toLowerCase();
  if(/counterpart|supplier|vendor|customer|distributor|client|company|party|employee|landlord|tenant/.test(l)) return { type:'party', maps:/counterpart|supplier|vendor|customer|distributor|client|company|party/.test(l)?'counterparty':'' };
  if(/expiry|expires|end date|termination date/.test(l)) return { type:'date', maps:'expiry' };
  if(/effective|commence|start date|date of this/.test(l)) return { type:'date', maps:'effDate' };
  if(/\bdate\b/.test(l)) return { type:'date', maps:'' };
  if(/notice/.test(l)) return { type:'num', maps:'noticePeriodDays' };
  if(/retention/.test(l)) return { type:'num', maps:'retentionPct' };
  if(/warrant|defects? liability|guarantee period/.test(l)) return { type:'num', maps:'warrantyMonths' };
  if(/value|amount|price|fee|salary|rent|consideration/.test(l)) return { type:'num', maps:'value' };
  if(/payment term|credit term/.test(l)) return { type:'text', maps:'paymentTerms' };
  if(/governing law|jurisdiction/.test(l)) return { type:'text', maps:'governingLaw' };
  if(/currency/.test(l)) return { type:'text', maps:'currency' };
  if(/days|months|number|quantity|percent/.test(l)) return { type:'num', maps:'' };
  return { type:'text', maps:'' };
}
/* Convert detected blanks into fields AND rewrite the body to use {{key}}.
   Returns { fields, body, converted }. */
function convertDetectedBlanks(text, detected){
  let body=String(text||'');
  const fields=[];
  for(const d of (detected||[])){
    const key=tplKeyFrom(d.label, fields);
    const shape=guessFieldShape(d.label);
    fields.push({ key, label:d.label.replace(/\s+/g,' ').trim(), type:shape.type, maps:shape.maps,
      required:!!shape.maps, def:'', opts:[] });
    // replace every occurrence of this exact marker
    body=body.split(d.raw).join('{{'+key+'}}');
  }
  return { fields, body, converted:fields.length };
}

/* ---------- validation ---------- */
const ISO_DATE=/^\d{4}-\d{2}-\d{2}$/;
function isRealDate(v){
  if(!ISO_DATE.test(String(v||''))) return false;
  const [y,m,d]=String(v).split('-').map(Number);
  const dt=new Date(Date.UTC(y,m-1,d));
  return dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d;
}
/* Validate one value against one field. Returns an error string or null. */
function validateField(f, raw){
  const v=String(raw==null?'':raw).trim();
  if(!v){ return f.required ? `${f.label} is required` : null; }
  if(f.type==='num'){ const n=Number(v.replace(/[, ]/g,''));
    if(!Number.isFinite(n)) return `${f.label} must be a number (got “${v}”)`;
    if(n<0) return `${f.label} cannot be negative`; return null; }
  if(f.type==='date'){ const iso=normaliseDateInput(v);
    if(!iso) return `${f.label} must be a date like 2026-12-31 or 31/12/2026 (got “${v}”)`; return null; }
  /* ---- AN OPTION IS A {v,l} PAIR HERE TOO (Young reported it 20 Sep 2026) ----
     This branch read `(f.opts||[]).map(String)`, which turns a pair into the
     string "[object Object]". It matched nothing, so a correctly answered
     select refused every answer, and the refusal named the options as objects:
       Which side are we on? must be one of: [object Object], [object Object],
       [object Object] (got "customer")
     The note beside `fieldOpt` says it is "asked by the coercer and by both
     field renderers" — THE VALIDATOR IS THE FOURTH READER and was never added
     to that list. It asks `fieldOptHit` now, which the coercer asks as well,
     so the wall and the coercion cannot disagree about what an answer names.
     The refusal prints the LABELS, because the labels are what the reader saw
     in the dropdown; the stored value is a word they were never shown. */
  if(f.type==='select'){ const opts=(f.opts||[]).map(fieldOpt);
    if(opts.length && !fieldOptHit(f, v))
      return `${f.label} must be one of: ${opts.map(o=>o.l).join(', ')} (got “${v}”)`; return null; }
  return null;
}
/* Accept the date formats a Kenyan spreadsheet actually contains. */
function normaliseDateInput(v){
  const t=String(v||'').trim(); if(!t) return null;
  if(isRealDate(t)) return t;
  let m=t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  if(m){ const iso=`${m[3]}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`; return isRealDate(iso)?iso:null; }
  const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  m=t.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if(m){ const mo=MON[m[2].slice(0,3).toLowerCase()]; if(!mo) return null;
    const iso=`${m[3]}-${String(mo).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`; return isRealDate(iso)?iso:null; }
  return null;
}
/* Coerce a validated value into the type the record should store. */
/* ---- AN OPTION MAY CARRY ITS OWN WORDS (18 Sep 2026, the sixth repair) ----
   Every select in these two lists used to store exactly what it printed, which
   is right for "auto-renew" and wrong for a question whose answers are a
   sentence ("We are the customer — we pay them") stored as one word
   ("customer"). An option is therefore a string OR a {v,l} pair, and this is
   the ONE reading of which is which, asked by the coercer and by both field
   renderers so a door cannot print one thing and store another. */
const fieldOpt = o => (o && typeof o === 'object') ? { v:String(o.v), l:String(o.l==null?o.v:o.l) }
                                                   : { v:String(o), l:String(o) };

/* WHICH OPTION DOES THIS ANSWER NAME — the ONE reading, asked by the validator
   and by the coercer, so a value the wall lets through is a value the coercion
   resolves. THE LABEL COUNTS AS WELL AS THE STORED VALUE: a bulk row or a
   pasted answer carries the sentence a person read, and refusing that while
   the coercer would happily have resolved it is the same drift pointing the
   other way. Null where nothing is named — the caller decides what that is. */
function fieldOptHit(f, raw){
  const v = String(raw==null?'':raw).trim().toLowerCase();
  return ((f && f.opts) || []).map(fieldOpt)
    .find(o => o.v.toLowerCase()===v || o.l.toLowerCase()===v) || null;
}

function coerceField(f, raw){
  const v=String(raw==null?'':raw).trim();
  if(!v) return '';
  if(f.type==='num') return Number(v.replace(/[, ]/g,''));
  if(f.type==='date') return normaliseDateInput(v)||'';
  if(f.type==='select'){ const hit=fieldOptHit(f, v); return hit?hit.v:v; }
  return v;
}

/* ---------- feed the repository ----------
   THE point of the task: every value goes into c.metadata, and the mapped ones
   also into the standard contract fields, so a contract created from a template
   arrives in the register fully populated with nothing typed twice. */
function applyTemplateValues(c, fields, values){
  c.metadata=c.metadata||{}; c.metadata.confidence=c.metadata.confidence||{};
  c.metadata.templateFields=c.metadata.templateFields||{};
  c.fields=c.fields||{};
  for(const f of (fields||[])){
    const v=coerceField(f, values[f.key]);
    c.fields[f.key]=v;
    c.metadata.templateFields[f.key]=v;
    if(v==='' || v==null) continue;
    // A human typed this. That is the one case where `high` is honest without a
    // further confirmation step.
    const set=(k,val)=>{ c.metadata[k]=val; c.metadata.confidence[k]='high'; };
    switch(f.maps){
      /* Our own entity. It is the same shape of fact as the counterparty and is
         stored beside it — the document reads it through contractParty(c). */
      case 'party': c.party=String(v); set('party', String(v)); break;
      case 'counterparty': c.counterparty=String(v); set('counterparty', String(v)); break;
      case 'value': c.value=Number(v)||0; if(c.value>0&&c.valueType==='none') c.valueType='estimated'; set('value', Number(v)||0); break;
      case 'expiry': c.expiry=String(v); set('expiryDate', String(v)); break;
      case 'effDate': c.fields.effDate=String(v); set('effectiveDate', String(v)); break;
      case 'folder': if(FOLDERS[v]) c.folder=String(v); break;
      case 'contractType': set('contractType', String(v)); break;
      case 'currency': set('currency', String(v)); break;
      /* ZERO IS NOT A NOTICE PERIOD. Every reader in the product does
         Number(…)||0 and treats 0 as "none stated", so storing a typed 0 would
         record a fact that means the opposite of what it says — and the renewal
         clock would count to the expiry while the record claimed an answer. The
         Key terms row DELETES the key for exactly this reason (wireKeyTerms,
         js/views/contract.js); two doors onto one fact have to agree about what
         an empty answer means. */
      case 'noticePeriodDays': { const nd=Number(v)||0; if(nd>0) set('noticePeriodDays', nd); break; }
      case 'paymentTerms': set('paymentTerms', String(v)); break;
      case 'governingLaw': set('governingLaw', String(v)); break;
      case 'category': set('category', String(v)); break;
      case 'retentionPct': set('retentionPct', Number(v)||0); break;
      case 'warrantyMonths': set('warrantyMonths', Number(v)||0); break;
      default: break;
    }
  }
  return c;
}

/* ---------- bulk creation from a spreadsheet ---------- */
const TPL_BULK_MAX = 200;
const _csvCell = v => `"${String(v==null?'':v).replace(/"/g,'""')}"`;
/* One column per field, plus a Name column so each draft can be titled. */
function bulkTemplateCsv(t){
  const fs=templateFields(t);
  const head=['Contract name', ...fs.map(f=>f.label + (f.required?' *':''))];
  const hint=['e.g. Distribution Agreement — Coast', ...fs.map(f=>
    f.type==='date' ? '2026-12-31'
    : f.type==='num' ? '2500000'
    : f.type==='select' ? (f.opts||[]).map(fieldOpt).map(o=>o.v).filter(Boolean).join(' | ')   /* a {v,l} pair is not a string: the hint printed [object Object] (12 Oct 2026) */
    : f.def || (f.type==='party'?'Acme Ltd':''))];
  return [head.map(_csvCell).join(','), hint.map(_csvCell).join(',')].join('\n');
}
const _normHead = s => String(s||'').toLowerCase().replace(/\*/g,'').replace(/[^a-z0-9]/g,'');
/* Parse + validate a whole sheet. Creates NOTHING — it returns rows and errors
   so the caller can refuse the entire batch if any cell is wrong. */
function parseBulkCsv(t, text){
  const fs=templateFields(t);
  const rows=parseCsv(text);
  if(rows.length<2) return { rows:[], errors:[{ row:0, cell:'', msg:'That CSV has no data rows.' }] };
  const head=rows[0].map(_normHead);
  const nameCol=head.findIndex(h=>h==='contractname'||h==='name'||h==='title');
  const colOf={};
  const errors=[];
  for(const f of fs){
    const i=head.findIndex(h=>h===_normHead(f.label)||h===_normHead(f.key));
    if(i<0) errors.push({ row:0, cell:f.label, msg:`The sheet is missing a column for “${f.label}”. Download the template CSV again.` });
    else colOf[f.key]=i;
  }
  if(errors.length) return { rows:[], errors };
  const body=rows.slice(1)
    // the downloaded template ships an example row — drop it rather than
    // creating a contract called "e.g. …"
    .filter(r=>!/^e\.g\./i.test(String(r[nameCol>=0?nameCol:0]||'').trim()))
    .filter(r=>r.some(v=>String(v||'').trim()!==''));
  if(!body.length) return { rows:[], errors:[{ row:0, cell:'', msg:'The sheet has headers but no filled-in rows.' }] };
  if(body.length>TPL_BULK_MAX)
    return { rows:[], errors:[{ row:0, cell:'', msg:`${body.length} rows — the cap is ${TPL_BULK_MAX} per run. Split the sheet.` }] };
  const out=[];
  body.forEach((r,i)=>{
    const rowNo=i+2;                    // 1-based, +1 for the header row
    const values={};
    for(const f of fs){
      const raw=r[colOf[f.key]];
      const err=validateField(f, raw);
      if(err) errors.push({ row:rowNo, cell:f.label, msg:err });
      else values[f.key]=coerceField(f, raw);
    }
    const name=String(nameCol>=0?(r[nameCol]||''):'').trim();
    if(!name) errors.push({ row:rowNo, cell:'Contract name', msg:'Contract name is required' });
    out.push({ rowNo, name, values });
  });
  return { rows:out, errors };
}
/* Create every draft in one pass. Only ever called once validation is clean. */
function createBulkFromTemplate(t, rows, opts={}){
  if(!canEdit()){ toast('Viewers cannot create contracts','err'); return []; }
  const u=currentUser();
  const batch='T-'+Date.now().toString(36).toUpperCase();
  const fs=templateFields(t);
  const tplName=t.name||t.kind||'template';
  const made=[];
  for(const r of rows){
    const c={ id:nextId(), name:r.name, counterparty:'', value:0, status:'Draft',
      template:t.builtin?t.id:null, source:t.builtin?undefined:'template',
      /* THE TEMPLATE'S OWN ANSWER, not a default. This said 'estimated' for
         everything, so a bulk run of NDAs came out marked as carrying money and
         every screen that asks isMonetary believed it — including the share
         dialog, which then refused to send until a value nobody owed was set. */
      folder:FOLDERS[t.folder]?t.folder:'corp', valueType:t.builtin?(t.valueType||'estimated'):templateValueType(t),
      lastAction:todayStr(), hash:null, signedAt:null, signatory:u?.name||'Authorized signatory',
      compliance:{iprs:false,pki:false}, expiry:null,
      comments:[{author:'System',role:'Automation',side:'internal',
        text:`Created from template “${tplName}” in bulk run ${batch}. The values from the spreadsheet are already filed as contract data — check them, then share for review.`,ts:fmtDT(nowISO())}],
      fields:{}, scan:null,
      audit:[{at:nowISO(),user:u?.name||'System',action:'Created',
        detail:`Bulk creation from template “${tplName}”${t.builtin?'':` v${window.templateVersionNo?templateVersionNo(t):1}`} · batch ${batch} · run by ${u?.name||'System'}`}],
      signatures:[], templateBatch:batch,
      // provenance — which template, at which version (see buildFromCustomTemplate)
      templateRef:t.id||null, templateId:t.builtin?null:(t.id||null), templateName:tplName,
      templateVersion:(window.templateVersionNo?templateVersionNo(t):1) };
    applyTemplateValues(c, fs, r.values);
    const tFmt=templateFormat(t);
    const bodyText=fillTemplateBody(templateBody(t), r.values, tFmt);
    if(bodyText && !t.builtin){
      c.redlineText=bodyText;
      c.format=tFmt;
      c.versions=[]; // captureVersion computes the text projection and canonical form for us
      if(window.captureVersion) captureVersion(c,`Template “${tplName}”`,u?.name||'System');
      if(!c.versions.length) c.versions=[{ n:1, at:nowISO(), by:u?.name||'System', label:`Template “${tplName}”`, text:bodyText, canon:bodyText, format:tFmt, body:bodyText }];
    }
    c._loaded=true; c._light=false; c._v=0;
    if(window.contractOwnerStamp) contractOwnerStamp(c);
    state.contracts.unshift(c);
  /* A NEW DRAFT OPENS ON KEY TERMS, not on its document — see
     wsTabDefaults. Registered at every creation site because there is no
     single funnel for creating a contract. */
  if(window.roomOpenOnTerms) roomOpenOnTerms(c.id);
  /* AND COPILOT READS IT (Young ruled 17 Sep 2026) — registered at every
     creation site beside roomOpenOnTerms, because there is no single funnel
     for creating a contract. See contractArrived. */
  if(window.contractArrived) contractArrived(c,{bulk:true});
    persist(c);
    made.push(c);
  }
  if(API_MODE()){ flushSaves().catch((err)=>{ globalThis.hatiQuiet?.('templatefields:createBulkFromTemplate', err);}); }
  return made;
}

/* ---- WHETHER A SAVED TEMPLATE'S CONTRACTS CARRY MONEY (the owner's list,
   27 Sep 2026) ----
   Every contract made from a saved template was stamped 'estimated', so an NDA
   saved as a company standard asked for a value nobody owed. The template's
   own answer wins where it gives one. Where it is silent, a template with a
   blank that fills the VALUE carries money; one with no such blank whose own
   name or type says it is a confidentiality agreement does not. Anything else
   stays 'estimated' — an absence is not read as "no money". */
const TPL_NO_MONEY_RE = /\b(?:nda|non[-\s]?disclosure|confidentiality)\b/i;
function templateValueType(t){
  if(!t) return 'estimated';
  if(t.valueType) return t.valueType;
  let fs=[]; try{ fs=templateFields(t)||[]; }catch(_){ globalThis.hatiQuiet?.('templatefields:templateValueType', _); fs=[]; }
  if(fs.some(f=>f&&f.maps==='value')) return 'estimated';
  const says=[t.kind,t.contractType,t.type,t.name].filter(Boolean).join(' ');
  return TPL_NO_MONEY_RE.test(says) ? 'none' : 'estimated';
}
Object.assign(window,{TPL_FIELD_TYPES,TPL_MAPS,TPL_BLANK,TPL_BULK_MAX,templateValueType,TPL_NO_MONEY_RE,tplMapLabel,tplKeyOk,tplKeyFrom,
  templateFields,templateBody,templateFormat,fillTemplateBody,bodyPlaceholders,detectBlanks,guessFieldShape,
  convertDetectedBlanks,validateField,normaliseDateInput,isRealDate,coerceField,applyTemplateValues,
  bulkTemplateCsv,parseBulkCsv,createBulkFromTemplate});

/* ============================================================
   THE CONTRACT ESSENTIALS, ASKED THE SAME WAY EVERY TIME
   ============================================================
   THE DEFECT THIS REPLACES. Whether you were asked who the contract is with
   depended entirely on WHICH template you picked:

     · a HaTi standard template asked, in the guided wizard
     · a company standard template asked NOTHING — it created the contract and
       dropped you in the workspace, so the counterparty, the value and the
       dates were only ever filled in later, if at all
     · a saved or counterparty template asked only if it happened to carry
       blanks; one with none created silently, like the company path

   The facts below are not template wording. They are the contract record — the
   register filters on the counterparty, the reports total the value, the
   calendar runs off the dates, and sharing and signing both refuse to proceed
   without an email. Which template the document came from is no reason to ask
   for them or not.

   So: ONE form, asked by every creation path. Nothing here is mandatory —
   "Skip for now" creates exactly what the path would have created on its own,
   because somebody drafting for their own file may genuinely not know the
   counterparty yet, and refusing to create the contract over it would be worse
   than asking again later.

   The fields carry `maps`, so applyTemplateValues (above) puts them on the
   contract — no second mapping to drift from the first. */
const CONTRACT_ESSENTIALS = [
  /* WHO WE ARE ON THIS ONE, ASKED BESIDE WHO THEY ARE. The two together are the
     sentence the paper opens with, so they are the first two questions on the
     form. See contractParty in js/core.js for why this is not the workspace. */
  { key:'party', get label(){ return i18t('tf_our_party'); }, type:'text', maps:'party',
    get hint(){ return i18t('tf_our_party_hint'); },
    /* Prefilled with the workspace, and that is the point rather than a
       shortcut: the old behaviour was the same assumption made SILENTLY. A
       filled box a drafter can see and overtype is the assumption made out
       loud. Left empty it falls back to exactly what it always said. */
    get def(){ return (typeof window!=='undefined' && window.FIRST_PARTY) || ''; } },
  { key:'counterparty', get label(){ return i18t('me_counterparty'); }, type:'text', maps:'counterparty',
    ph:'Full registered name' },
  { key:'cpemail',      label:'Their email',  type:'email', maps:null,
    get ph(){ return (typeof jxEg==='function'&&jxEg('theirEmail'))||'them@company.co.ke'; }, hint:'so you can send it to them' },
  { key:'value',        get label(){ return i18t('tf_contract_value'); }, type:'num', maps:'value',
    ph:'0', hint:'if known' },
  /* ---- WHICH SIDE OF THE MONEY WE ARE ON (the sixth repair, 18 Sep 2026) ----
     Never asked anywhere, at any door, so `metadata.category` was only ever
     filled by the extractor reading an UPLOADED document — and the payment
     terms analysis, which is good, was blind across every contract HaTi drafted
     itself. It is the one question that reading cannot work out from our own
     paper: the same supply template is a purchase to one business and a sale
     to another.
     THREE ANSWERS, AND THE THIRD WRITES NOTHING. "Neither" is not a category —
     applyTemplateValues skips an empty value — so a contract that is not about
     buying or selling records no claim, and the extractor may still fill it
     later from the wording. The two that do write land on the SAME field the
     upload path writes, so paySide has one reading and not two. */
  { key:'side', get label(){ return i18t('tf_our_side'); }, type:'select', maps:'category', required:false, def:'',
    /* NO SIDE IS PRESELECTED (9 Oct 2026): the empty answer read "Neither —
       no one pays", a claim, even with a value typed beside it. It writes
       nothing either way, so it now says what it is — not recorded — and
       HaTi never guesses who pays. tf_side_none is inert in both books. */
    get opts(){ return [ { v:'', l:i18t('tf_side_unset') },
                         /* THE RECORD STORES THE OTHER COMPANY'S KIND (owner, 3 Dec 2026, MK-527 fix 1): 'supplier' = they supply
                            us, so we pay them and we are the customer; 'customer' = they buy from us, so they pay us */
                         { v:'supplier', l:i18t('tf_side_customer') },
                         { v:'customer', l:i18t('tf_side_supplier') } ]; } },
  { key:'effDate',      label:'Start date',   type:'date', maps:'effDate' },
  { key:'expiry',       label:'End date', type:'date', maps:'expiry' },
  /* ---- WHERE THIS ONE IS FILED (Young ruled 18 Sep 2026) ----
     The same question, in the same words, as the wizard's own last field and
     the upload dialog's picker — see TEMPLATE_BASE_FIELDS in js/templates.js
     for why it is asked at all. Never required: left alone it answers exactly
     what the template answered before this question existed, because the
     caller puts that in the box. */
  { key:'folder', get label(){ return i18t('tl_stream'); }, type:'stream', maps:'folder' },
];
/* The value label carries the workspace's own currency, so a Kenyan workspace
   asks for KES and a Swedish one for SEK rather than both being told "value". */
function essentialFields(){
  const cur = (typeof jxCurrency==='function') ? jxCurrency() : '';
  return CONTRACT_ESSENTIALS.map(f => f.key==='value'
    ? { ...f, label: cur ? `Contract value (${cur})` : f.label } : f);
}
/* opts: { title, blurb, createLabel, values, onCreate(values, cpEmail), onSkip }
   onCreate receives the validated values keyed as above; onSkip receives
   nothing, because skipping means "create it with what you already had".
   `values` is an optional {key: value} map — what "draft from a sentence"
   read out of the reader's own words (js/draft.js) — moved onto each field's
   default, so the form draws exactly as it always did with some boxes already
   filled and every one of them still editable. */
const FIELD_GRID_CSS = 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--s-3)';
function openContractEssentials(opts){
  const o = opts || {};
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fs0 = (o.values && typeof draftApplyPrefill==='function')
    ? draftApplyPrefill(essentialFields(), o.values) : essentialFields();
  /* ---- THE CALLER'S OWN STREAM GOES IN THE BOX, BY DESCRIPTOR ----
     essentialFields() returns the SHARED entries by reference for every field
     but `value`, so writing a default straight onto one would freeze one
     template's filing onto the next contract created from any other. The
     getter trap, in its filing costume. Copied the way builtinTemplateFields
     copies, so the label getter survives a language change. */
  const fs = fs0.map(f => {
    if (f.key !== 'folder' || o.folder == null) return f;
    const cl = Object.defineProperties({}, Object.getOwnPropertyDescriptors(f));
    cl.def = String(o.folder || '');
    return cl;
  });
  /* ---- A FIELD COLUMN MAY NOT GROW PAST ITS SHARE (Young reported it
     20 Sep 2026: the End date and Value stream boxes overlapping) ----
     `1fr` is `minmax(auto, 1fr)`, and `auto` FLOORS a track at its content's
     min-content width. A date input's min-content is the BROWSER'S, not ours:
     measured, Chromium wants 151px and never blows out, while Safari — which
     is where the report came from, drawing "20. Sep 2026" with a stepper — is
     far wider than the 226px share. The track grew, the two-column grid
     overflowed its own container, and the boxes ran under the contract
     preview beside them.
     `minmax(0,1fr)` caps the track at its share. THE CLASS IS THE OTHER HALF
     AND CANNOT BE WRITTEN INLINE: a grid ITEM is floored at its own
     min-content too, so `.field-grid > *{min-width:0}` in HaTi's own sheet is
     what lets the label shrink to the track. Either half alone still overflows
     in a browser whose date control is wide.
     THREE DOORS ASK THIS QUESTION IN THIS SHAPE — this one, the wizard's
     answer step and the saved-template fill — so the declaration is stated
     ONCE here and read through `window` by the other two, with the literal as
     the fallback for a stage that has not loaded this file. */
  const ST = 'width:100%;height:var(--field-h,28px);border:var(--fld-edge);border-bottom:var(--fld-under);'
    + 'background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x,10px);font:inherit;font-size:var(--t-body);outline:none;color:inherit';
  const input = f => {
    /* A value stream is the product's own list, with its "+ New value stream"
       sentinel — see the wizard for the pair. */
    if (f.type==='stream') return `<label style="display:block">
      <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${esc(f.label)}</span>
      <select id="ce-${f.key}" style="${ST}">${
        (typeof folderOptionsHtml==='function') ? folderOptionsHtml(f.def||null, false, { reach:true }) : ''}</select></label>`;
    /* WHO PAYS WHOM, as the three presses every form asks it with (payWhoHtml; owner-reported 1 Dec 2026: a company
       template's form still drew it as a dropdown); the box Create reads is still #ce-side */
    if (f.key==='side' && f.maps==='category' && typeof payWhoHtml==='function') return `<div class="pw-field" style="display:block">
      <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${esc(f.label)}</span>${payWhoHtml('ce-side', f.def, f.sideAsk)}</div>`;
    /* The same control the wizard's answer step draws for a select, so the two
       creation doors ask this question in one shape. */
    if (f.type==='select') return `<label style="display:block">
      <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${esc(f.label)}</span>
      <select id="ce-${f.key}" style="${ST}"${(typeof needAttrs==='function'?needAttrs(f,f.def||((f.opts||[])[0]!=null?fieldOpt(f.opts[0]).v:'')):'')}>${(f.opts||[]).map(fieldOpt).map(o=>
        `<option value="${esc(o.v).replace(/"/g,'&quot;')}"${String(f.def||'')===o.v?' selected':''}>${esc(o.l)}</option>`).join('')}</select></label>`;
    const it = f.type==='date' ? 'date' : (f.type==='num' ? 'number' : (f.type==='email' ? 'email' : 'text'));
    return `<label style="display:block">
      <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${esc(f.label)}${
        ''}</span>
      <input id="ce-${f.key}" type="${it}"${(typeof needAttrs==='function'?needAttrs(f,f.def):'')} value="${esc(f.def||'').replace(/"/g,'&quot;')}" placeholder="${esc(f.ph||'')}" style="${ST}"></label>`;
  };
  /* ---- THE PAPER BESIDE THE QUESTIONS, ON THIS DOOR TOO (Young ruled 18 Sep
     2026, off two screenshots: "Make sure all drafted templates come with the
     page on the right but just for filling in the basic entry fields currently
     on the pop-ups") ----
     The wizard and the saved-template fill screen gained this on 18 Sep and
     this door — the published company standard, and a saved template with no
     blanks — did not, so the one creation screen that shows the LEAST about
     what it is making showed nothing at all. The questions do not change by a
     box: the owner asked for the paper, not for more to answer.
     Same three names as the other two doors (fillPreviewPaneHtml / …Wire /
     …Fits) and the same width rule, so there is one preview in the product and
     not three. */
  const _pv = (typeof fillPreviewFits==='function') && fillPreviewFits() && typeof o.paper === 'function';
  /* ---- THE QUESTIONS, THE CHECK AND THE PRESS ARE ONE SET, WHICHEVER
     FRAME THEY ARE DRAWN IN (the New agreement pop-up, 21 Sep 2026) ----
     The pop-up hosts these boxes in its own right-hand card, so the grid, the
     validation and the two acts are built ONCE here and either mounted into a
     caller's element (`o.host`) or into this door's own dialog. A second copy
     of the form would be the one that drifts. */
  const gridHtml = `<div class="ce-grid field-grid" style="${FIELD_GRID_CSS};align-content:start">${fs.map(input).join('')}</div>`;
  const errHtml = `<div id="ce-err" style="font-size:var(--t-label);color:var(--st-ruby-fg);min-height:15px;margin-top:var(--s-2)"></div>`;
  const wire = () => {
    if(typeof bindFolderSelect==='function')
      fs.filter(f=>f.type==='stream').forEach(f=>{
        const el=document.getElementById('ce-'+f.key); if(el) bindFolderSelect(el);
      });
  };
  /* THE PAGE STAYS UP UNTIL THE NEXT ONE TAKES THE SCREEN (owner, 13 Oct
     2026: "it glitches and first pushes me to the contracts page"). The
     company's templates are minted on the server, and closing first left the
     page underneath on show for the whole round trip. The act runs with this
     screen still standing; "Complete the details" replaces it in the same
     breath (applyWsTabs), and this closes only if nothing did. */
  const handOver = async run => {
    const mine = o.host || document.getElementById('ce-err');
    let ret = null;
    try{ ret = run(); }catch(e){ if(mine && mine.isConnected) closeModal(); throw e; }
    if(ret && typeof ret.then === 'function'){ try{ await ret; }catch(_){ globalThis.hatiQuiet?.('templatefields:handOver', _);} }
    if(mine && mine.isConnected) closeModal();
  };
  const skip = () => handOver(() => o.onSkip ? o.onSkip() : null);
  const create = () => {
    const values = {}, errs = [];
    for(const f of fs){
      const el = document.getElementById('ce-'+f.key);
      const raw = el ? String(el.value||'').trim() : '';
      if(f.key==='cpemail'){
        if(raw && !/.+@.+\..+/.test(raw)) errs.push(`"${raw}" is not an email address — leave it blank if you do not have it yet.`);
        else values.cpemail = raw;
        continue;
      }
      const e = (typeof validateField==='function') ? validateField({ ...f, required:false }, raw) : null;
      if(e) errs.push(e); else values[f.key] = raw;
    }
    /* The same term check the wizard makes: a contract whose term runs
       backwards lands in the register already expired and schedules its
       renewal reminder in the past. */
    if(values.effDate && values.expiry && String(values.expiry) < String(values.effDate))
      errs.push(`The expiry date (${values.expiry}) is before the start date (${values.effDate}) — check the term.`);
    if((values.counterparty||'').length > 120)
      errs.push('The counterparty name is longer than 120 characters — use the registered name.');
    const err = document.getElementById('ce-err');
    if(errs.length){ if(err) err.textContent = errs.length===1?errs[0]:`${errs.length} things need fixing: ${errs.join(' · ')}`; return false; }
    return handOver(() => o.onCreate ? o.onCreate(values, values.cpemail||'') : null).then(() => true);
  };
  if(o.host){
    o.host.innerHTML = gridHtml + errHtml;
    wire();
    /* The paper beside the questions, where the host has a column for it:
       the pane is drawn into `o.paperHost` and the link is wired on
       `o.root`, the element that holds both. */
    if(o.paperHost && typeof o.paper==='function' && typeof fillPreviewPaneHtml==='function'){
      o.paperHost.innerHTML = fillPreviewPaneHtml(0);
      ceWirePreview(fs, o, o.root || o.host);
    }
    return { create, skip, count: fs.length };
  }
  /* ---- ITS OWN DIALOG IS THE ONE EDIT POP-UP, THE LEGORA WAY (f1120) ----
     Each question a line, the label beside the words, no boxes; more than about seven lines is a NEXT STEP, never
     a scroll, so the eight questions are two steps — who the agreement is between, then its term, money and
     stream — both in the one form, so Create reads every box wherever the reader stands. Create, Skip and Cancel
     are the three acts they always were; the paper still sits beside the questions where it fits (18 Sep 2026).
     A host (the New agreement sheet) is handed the grid above, unchanged. */
  const CE_STEP_ONE = ['party','counterparty','cpemail','side'];
  const panes = [fs.filter(f => CE_STEP_ONE.includes(f.key)), fs.filter(f => !CE_STEP_ONE.includes(f.key))].filter(p => p.length);
  const stepNames = [i18t('tf_step_parties'), i18t('tf_step_terms')];
  const stepsAt = n => panes.length > 1 ? stepNames.map((s,i) => i===n ? `<b>${esc(s)}</b>` : esc(s)).join(' · ') : '';
  const lgpLine = f => {
    const na = (typeof needAttrs==='function') ? needAttrs(f, f.type==='select' ? (f.def||((f.opts||[])[0]!=null?fieldOpt(f.opts[0]).v:'')) : f.def) : '';
    /* needAttrs may carry its own class; it joins the line's, never a second class attribute */
    const needCls = /class="need-empty"/.test(na) ? ' need-empty' : '', nAttr = na.replace(/ class="need-empty"/, '');
    let ctl;
    if (f.type==='stream') ctl = `<select id="ce-${f.key}" class="lgp-in">${
      (typeof folderOptionsHtml==='function') ? folderOptionsHtml(f.def||null, false, { reach:true }) : ''}</select>`;
    else if (f.type==='select') ctl = `<select id="ce-${f.key}" class="lgp-in${needCls}"${nAttr}>${(f.opts||[]).map(fieldOpt).map(o=>
      `<option value="${esc(o.v).replace(/"/g,'&quot;')}"${String(f.def||'')===o.v?' selected':''}>${esc(o.l)}</option>`).join('')}</select>`;
    else { const it = f.type==='date' ? 'date' : (f.type==='num' ? 'number' : (f.type==='email' ? 'email' : 'text'));
      ctl = `<input id="ce-${f.key}" type="${it}" class="lgp-in${needCls}"${nAttr} autocomplete="off" value="${esc(f.def||'').replace(/"/g,'&quot;')}" placeholder="${esc(f.ph||'')}">`; }
    return `<label class="lgp-row"><span class="lgp-k">${esc(f.label)}</span><span class="lgp-v">${ctl}</span></label>`;
  };
  const formHtml = `<form class="lgp" id="ce-form" novalidate>
    <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${esc(o.title||'New contract')}</h3>
      ${panes.length > 1 ? `<p class="lgp-sub lgp-steps" id="ce-steps">${stepsAt(0)}</p>` : ''}
      <p class="lgp-sub">${esc(o.blurb||'')} ${esc(i18t('tf_skip_later'))}</p></div>
      <button type="button" class="lgp-x" data-lgp-close tabindex="-1" aria-label="${esc(i18t('lgp_close'))}">${typeof icon==='function'?icon('x','w-4 h-4'):''}</button></div>
    <div class="lgp-bd">
      ${panes.map((p,i) => `<div data-ce-pane="${i}"${i?' hidden':''}>${p.map(lgpLine).join('')}</div>`).join('')}
      <p class="lgp-err" id="ce-err" role="alert"></p>
    </div>
    <div class="lgp-ft">
      <button type="button" class="ui-btn lgp-back" data-ce-back hidden>‹ ${esc(i18t('lgp_back'))}</button>
      <span class="lgp-sp"></span>
      <button type="submit" id="ce-create" class="ui-btn ui-btn-primary lgp-go">${esc(o.createLabel||'Create draft')}</button>
      ${panes.length > 1 ? `<button type="button" class="ui-btn" data-ce-next>${esc(i18t('of_next'))}</button>` : ''}
      <button type="button" id="ce-skip" class="ui-btn" title="${esc(i18t('lib_create_now_fill_later'))}">${i18t('wz_skip_for_now')}</button>
      <button type="button" data-dlg-cancel id="ce-cancel" class="ui-btn">${i18t('act_cancel')}</button>
    </div></form>`;
  openModal(_pv ? `<div id="ce-cols" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--s-4);align-items:start">
    ${formHtml}<div style="padding:22px 24px 18px 0;min-width:0">${fillPreviewPaneHtml(0)}</div></div>` : formHtml,
    { maxWidth:_pv?'1040px':(window.LGP_W||'480px'), ownFrame:true, label:o.title||'New contract' });

  if(_pv) ceWirePreview(fs, o);

  wire();
  let at = 0;
  const goStep = n => { at = Math.max(0, Math.min(panes.length-1, n));
    document.querySelectorAll('#ce-form [data-ce-pane]').forEach(el => el.toggleAttribute('hidden', Number(el.getAttribute('data-ce-pane'))!==at));
    document.querySelector('#ce-form [data-ce-back]')?.toggleAttribute('hidden', at===0);
    document.querySelector('#ce-form [data-ce-next]')?.toggleAttribute('hidden', at===panes.length-1);
    const st = document.getElementById('ce-steps'); if(st) st.innerHTML = stepsAt(at); };
  document.querySelector('#ce-form [data-ce-next]')?.addEventListener('click', () => goStep(at+1));
  document.querySelector('#ce-form [data-ce-back]')?.addEventListener('click', () => goStep(at-1));
  document.getElementById('ce-cancel').addEventListener('click', closeModal);
  document.getElementById('ce-skip').addEventListener('click', skip);
  document.getElementById('ce-create').addEventListener('click', create);
  return { create, skip, count: fs.length };
}
/* ---- THE PAPER THIS DOOR IS ABOUT TO CREATE ----
   The wording is the CALLER's to supply, because only the caller knows where it
   comes from: a saved template with no blanks holds it already, a published
   company standard has to read its version off the server. `o.paper` answers a
   string or a promise of one, so this function never learns what a template is.

   A WAIT AND A FAILURE BOTH SAY SO. A pane that sits empty while a fetch is out
   reads as a product that drew nothing, and one that stays empty after a
   refusal reads as a contract with no wording — the silent-failure fault this
   codebase names by name. Both get a sentence in the pane's own caption slot.

   IT NEVER BLOCKS THE PRESS. Create and Skip do exactly what they did with no
   preview at all; this only draws. */
function ceWirePreview(fs, o, root){
  const say = txt => {
    const cap = document.getElementById('tf-preview-left');
    if(cap) cap.textContent = txt ? ' \u00b7 ' + txt : '';
  };
  /* THE WORDING IS HELD IN THIS SITTING'S OWN CLOSURE, never on the function:
     a second dialog opened after this one must not read the first one's paper. */
  let held = '';
  const readNow = () => {
    const values = {};
    for(const f of fs){ const el = document.getElementById('ce-'+f.key);
      if(el) values[f.key] = String(el.value||'').trim(); }
    return { body: held, format: o.format, name: o.title||'', values };
  };
  say(i18t('tf_preview_reading'));
  let got;
  try{ got = o.paper(); }catch(_){ globalThis.hatiQuiet?.('templatefields:ceWirePreview (1)', _); got = null; }
  Promise.resolve(got).then(body => {
    held = String(body||'');
    /* The dialog may already be gone — a reader who pressed Skip while the
       version was in flight is not waiting for anything. */
    if(!document.getElementById('tf-preview')) return;
    if(!held){ say(i18t('tf_preview_none')); return; }
    say('');
    if(typeof fillPreviewWire==='function')
      fillPreviewWire(root || document.getElementById('ce-cols'), 'essentials', readNow);
  }).catch((err) => { globalThis.hatiQuiet?.('templatefields:ceWirePreview (2)', err); if(document.getElementById('tf-preview')) say(i18t('tf_preview_none')); });
}
/* Put the essentials onto an already-created contract, using the same mapping
   the template paths use. Returns true if anything was actually set. */
function applyContractEssentials(c, values){
  if(!c || !values) return false;
  const fs = essentialFields().filter(f => f.maps);
  const any = fs.some(f => String(values[f.key]||'').trim() !== '') || String(values.cpemail||'').trim() !== '';
  if(!any) return false;
  applyTemplateValues(c, fs, values);
  const em = String(values.cpemail||'').trim();
  /* Into the address book, through its one writer (js/participants.js). */
  if(em){ if(typeof window!=='undefined' && window.contactSet) window.contactSet(c,{ main:true, email:em }); else c.counterpartyEmail = em; }
  return true;
}
/* ---- WHO PAYS WHOM (round 3 of the first-timer rounds, owner picked "Who pays
   whom", 22 Oct 2026) ----
   "Which side are we on? We are the customer / the supplier" was read by a
   first-timer the wrong way round ("customer" = the people who buy from us), and
   the wrong answer quietly turned every payment reading the other way. The SAME
   field (key side, maps category, values customer · supplier · nothing) is now
   asked as three presses, and the answer's meaning is said under it. ONE builder
   for every form that asks it (the New agreement form's wzFieldHtml, the company
   template's fill form); the box the forms read stays an input with the field's
   own id, so Create reads it as before. "No money" writes nothing, as "Not
   recorded" did. */
/* ONE STORED MEANING (owner, 3 Dec 2026, MK-527 fix 1: "we pay them" was read as "they pay us"): metadata.category names
   the OTHER company's kind, as every reader of it does (the upload reader, the charts, the Board's lenses, paySide) —
   'supplier' = they supply us, WE PAY THEM, we are the customer; 'customer' = they buy from us, THEY PAY US. The
   presses say it from our side; what they store is that one meaning. */
const SIDE_WE_PAY = 'supplier', SIDE_THEY_PAY = 'customer';
const PAY_WHO = [[SIDE_WE_PAY, 'tf_pw_we_pay'], [SIDE_THEY_PAY, 'tf_pw_they_pay'], ['none', 'tf_pw_no_money']];
function payWhoSay(k){ return k === SIDE_WE_PAY ? i18t('tf_pw_say_customer') : k === SIDE_THEY_PAY ? i18t('tf_pw_say_supplier') : k === 'none' ? i18t('tf_pw_say_none') : ''; }
function payWhoHtml(id, def, ask){
  const v = (def === 'customer' || def === 'supplier') ? def : '';
  /* WORDS AND PAPER DISAGREE (MK-527 fix 1): nothing chosen, and the line asks which it is in both their words */
  const pwWord = k => i18t(k === SIDE_WE_PAY ? 'tf_pw_we_pay' : 'tf_pw_they_pay');
  const askSay = ask && ask.words && ask.paper && ask.words !== ask.paper && !v ? i18t('tf_pw_ask', { words: pwWord(ask.words), paper: pwWord(ask.paper) }) : '';
  const e = x => String(x == null ? '' : x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  return `<div class="pw" data-pw-for="${e(id)}" data-pw-now="${v}"><span class="na-seg pw-seg" role="radiogroup" aria-label="${e(i18t('tf_our_side'))}">${PAY_WHO.map(([k, w]) =>
    `<button type="button" class="na-seg-b" role="radio" data-pw-v="${k}" aria-checked="${v === k}">${e(i18t(w))}</button>`).join('')}</span>`
    + `<input id="${e(id)}" type="text" hidden value="${v}" data-pw-input><span class="pw-say${askSay ? ' is-ask' : ''}" data-pw-say>${e(askSay || payWhoSay(v))}</span></div>`;
}
/* the press, and an answer written into the box from elsewhere (a carried answer, Jambo's fill): the presses follow the box */
function payWhoSet(wrap, k){
  if (!wrap) return;
  const box = wrap.querySelector('[data-pw-input]'); if (box) box.value = (k === 'customer' || k === 'supplier') ? k : '';
  wrap.setAttribute('data-pw-now', k || '');
  wrap.querySelectorAll('[data-pw-v]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-pw-v') === k)));
  const say = wrap.querySelector('[data-pw-say]'); if (say){ say.textContent = payWhoSay(k); say.classList.remove('is-ask'); }
}
if (typeof document !== 'undefined' && document.addEventListener && !document._pwWired){
  document._pwWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-pw-v]') : null; if (!b) return;
    const wrap = b.closest('[data-pw-for]'); if (!wrap) return;
    e.preventDefault(); payWhoSet(wrap, b.getAttribute('data-pw-v'));
    const box = wrap.querySelector('[data-pw-input]'); if (box) try { box.dispatchEvent(new Event('change', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('templatefields:load', _);}
  });
  document.addEventListener('input', e => {
    const box = e.target && e.target.matches && e.target.matches('[data-pw-input]') ? e.target : null; if (!box) return;
    const wrap = box.closest('[data-pw-for]'); const v = String(box.value || '');
    if (wrap && v !== (wrap.getAttribute('data-pw-now') === 'none' ? '' : wrap.getAttribute('data-pw-now'))) payWhoSet(wrap, (v === 'customer' || v === 'supplier') ? v : '');
  });
}
Object.assign(window,{SIDE_WE_PAY,SIDE_THEY_PAY,PAY_WHO,payWhoSay,payWhoHtml,payWhoSet,CONTRACT_ESSENTIALS,essentialFields,fieldOpt,fieldOptHit,FIELD_GRID_CSS,openContractEssentials,ceWirePreview,applyContractEssentials});

/* ============================================================
   THE PAPER BESIDE THE QUESTIONS (the build plan's upgrade 2, 18 Sep 2026)
   ============================================================
   Both routes into a contract ended on the same screen — a two-column grid of
   labelled boxes and a Create button — and only after the press did the
   agreement appear. If a number went in wrong you found out in the contract
   room.

   IT IS A SMALL BUILD BECAUSE THE PARTS EXIST. Two of them, both already pure:
   `applyTemplateValues` fills a built-in template's blanks onto a record, and
   `fillTemplateBody` fills a saved template's {{placeholders}}. Each create
   path calls one of them and then does the side effects — mint an id, stamp an
   owner, push onto state, persist. The preview calls the SAME function and
   stops before all of that, so what is drawn is what the press would make,
   rather than a second renderer's opinion of it.

   THE THROWAWAY CONTRACT NEVER REACHES ANYTHING. It has no id, it is not on
   `state.contracts`, nothing persists it and nobody stamps it. The one thing
   done to it is `docBody`, which reads.

   AND THE LINK IS THE ONE BUILT FOR THE DOCUMENT TAB (17 Sep): a cursor in a
   box lights the matching word on the paper. That machinery is scoped to
   `#doc-canvas` / `#tplform-section`, which this dialog is neither of, so the
   dialog gets its own three-line wiring over the SAME class — `is-fieldlit`,
   the product's own — rather than a second visual language. */
const FILL_PREVIEW_MIN_W = 1000;   /* under this the dialog keeps one column */
/* Does this screen have room for two columns? MEASURED rather than assumed:
   the boxes need their own width and the paper needs enough to be worth
   reading, and below that a preview would squeeze the questions. */
function fillPreviewFits(){
  try{ return typeof window!=='undefined' && (window.innerWidth||0) >= FILL_PREVIEW_MIN_W; }
  catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewFits', _); return false; }
}
/* THE CONTRACT THE PRESS WOULD MAKE, and nothing else about it.
   kind 'builtin':    {tid, vars, values} — the wizard's own three.
   kind 'saved':      {t, values} — the saved-template fill screen's two.
   kind 'essentials': {body, format, name, values} — the third door (18 Sep
     2026), where the WORDING is already complete and the questions are the
     contract's own record facts. The caller hands the paper because only the
     caller knows where it came from: a saved template with no blanks has it in
     hand, a published company standard reads its version off the server. What
     this function does with it is what every other kind does — build the
     throwaway and let docBody draw it. */
function fillPreviewContract(kind, o){
  o = o || {};
  const base = { id:'', name:'', status:'Draft', fields:{}, metadata:{},
    audit:[], signatures:[], comments:[], value:0, expiry:null, scan:null,
    counterparty:'', _preview:true };
  try{
    if(kind === 'essentials'){
      const body = String(o.body == null ? '' : o.body);
      if(!body) return null;
      base.name = String(o.name || '');
      base.template = null; base.source = 'template';
      base.redlineText = body;
      base.format = (typeof docFormat === 'function') ? docFormat(o.format) : (o.format || 'text');
      /* THE SAME MAPPING THE PRESS USES. applyContractEssentials is what the
         create path calls on the real record, so party, counterparty, value
         and the dates land here exactly where they land there — no second
         mapping to drift from the first. */
      if(typeof applyContractEssentials === 'function') applyContractEssentials(base, o.values || {});
      return base;
    }
    if(kind === 'saved'){
      const t = o.t; if(!t) return null;
      const fs = templateFields(t);
      const fmt = templateFormat(t);
      const cpF = fs.find(x => x.maps === 'counterparty');
      base.counterparty = cpF ? String((o.values||{})[cpF.key] || '') : '';
      base.name = t.name + (base.counterparty ? ' \u2014 ' + base.counterparty : '');
      base.party = String(o.party || '').trim() || undefined;
      base.template = null; base.source = 'template'; base.valueType = templateValueType(o.t);
      base.redlineText = fillTemplateBody(templateBody(t), o.values || {}, fmt);
      base.format = fmt;
      applyTemplateValues(base, fs, o.values || {});
      return base;
    }
    const T = (typeof TEMPLATES !== 'undefined' && TEMPLATES) || {};
    const t = T[o.tid]; if(!t) return null;
    base.template = o.tid; base.folder = t.folder; base.valueType = t.valueType;
    applyTemplateValues(base, o.vars || [], o.values || {});
    base.name = (t.name || t.kind || '') + (base.counterparty ? ' \u2014 ' + base.counterparty : '');
    if(t.valueType === 'none'){ base.value = 0; base.valueType = 'none'; }
    return base;
  }catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewContract', _); return null; }
}
/* The paper itself, through the product's ONE document renderer. A preview
   that draws from anywhere else is the two-screens-disagreeing fault this
   codebase pays for most. */
function fillPreviewHtml(kind, o){
  const c = fillPreviewContract(kind, o);
  if(!c) return '';
  try{ return (typeof docBody === 'function') ? docBody(c) : ''; }catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewHtml', _); return ''; }
}
/* Repaint on a keystroke. Cheap by construction — docBody is a string build
   with no round trip — but still coalesced to one paint per frame, because a
   fast typist should not queue twelve of them. */
let _fillPaintTimer = null;
function fillPreviewPaint(kind, read){
  const host = (typeof document !== 'undefined') && document.getElementById('tf-preview');
  if(!host) return;
  if(_fillPaintTimer){ try{ clearTimeout(_fillPaintTimer); }catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewPaint (1)', _);} }
  _fillPaintTimer = setTimeout(() => {
    _fillPaintTimer = null;
    const h = (typeof document !== 'undefined') && document.getElementById('tf-preview');
    if(!h) return;
    /* The box with the caret in it, remembered ACROSS the repaint: the paper
       is rebuilt, so the lit word is a new element every time. */
    const lit = (typeof document !== 'undefined' && document.activeElement)
      ? fillPreviewKeyOf(document.activeElement) : '';
    const o = read();
    try{ h.innerHTML = fillPreviewHtml(kind, o); }catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewPaint (2)', _); h.innerHTML = ''; }
    const cap = document.getElementById('tf-preview-left');
    if(cap && fillPreviewCounts(kind)){ const n = fillPreviewLeft(o && o.values);
      cap.textContent = n ? ' \u00b7 ' + i18tn('tf_preview_left', n, { n }) : ''; }
    if(lit) fillPreviewLight(lit);
  }, 0);
}
/* Which answer is this box? The dialog's own boxes are `tf-<key>` / `wz-<key>`
   and the paper's blanks carry the product's own four attributes, so the two
   sides are matched on the KEY rather than on a shape. */
function fillPreviewKeyOf(el){
  if(!el || !el.getAttribute) return '';
  const id = String(el.id || '');
  const m = /^(?:tf|wz)-(.+)$/.exec(id);
  return m ? m[1] : '';
}
/* Light the word, and NEVER take the caret: the reader is typing. Uses the
   product's own class so the dialog and the Document tab cannot drift about
   what "this is the bit you are answering" looks like. */
function fillPreviewLight(key){
  if(typeof document === 'undefined') return false;
  const host = document.getElementById('tf-preview');
  if(!host) return false;
  host.querySelectorAll('.is-fieldlit').forEach(el => el.classList.remove('is-fieldlit'));
  const k = String(key || ''); if(!k) return false;
  const q = (window.CSS && CSS.escape) ? CSS.escape(k) : k.replace(/["\\]/g, '\\$&');
  const node = host.querySelector(`[data-field="${q}"]`)
    || host.querySelector(`[data-sync="${q}"]`)
    || host.querySelector(`[data-blankf="${q}"]`);
  if(!node) return false;
  node.classList.add('is-fieldlit');
  /* IT SCROLLS THE PREVIEW'S OWN SCROLLER AND NOTHING ELSE — `nearest` so a
     word already on screen does not move the page, and `auto` because a smooth
     scroll on what is really a keystroke reads as the dialog wobbling. */
  if(typeof node.scrollIntoView === 'function'){
    try{ node.scrollIntoView({ block:'nearest', inline:'nearest', behavior:'auto' }); }catch(_){ globalThis.hatiQuiet?.('templatefields:fillPreviewLight', _);}
  }
  return true;
}
/* ONE WIRING FOR BOTH DOORS. `root` is the dialog, `read` gives the answers as
   they stand, `kind` says which of the two papers to build. */
function fillPreviewWire(root, kind, read){
  if(!root || !root.addEventListener) return;
  root.addEventListener('input', () => fillPreviewPaint(kind, read));
  root.addEventListener('change', () => fillPreviewPaint(kind, read));
  root.addEventListener('focusin', e => {
    const k = fillPreviewKeyOf(e.target); if(k) fillPreviewLight(k);
  });
  fillPreviewPaint(kind, read);
}
/* The right-hand column: a caption that says what it is and how many answers
   are still open, over the paper. Drawn by both doors, so neither can give it
   different clothes. */
/* THE COUNT IS LIVE OR IT IS NOT DRAWN. Written once at the draw it was a
   number the very next keystroke contradicted, which is worse than silence —
   so it is repainted by fillPreviewPaint off the same answers the paper is
   built from, and there is one arithmetic for both. */
/* ---- AND THE COUNT IS ONLY DRAWN WHERE IT IS TRUE (18 Sep 2026) ----
   "N blanks left" counts the answers that are still empty, and on two of the
   three doors those answers ARE the document's own blanks. On the essentials
   door they are not: the wording there is already complete and the questions
   are the contract's record facts — counterparty, value, the dates — so the
   same arithmetic would print a number about the form and attach it to the
   paper. A count that is false is worse than no count, so this door's caption
   says what the pane is and stops. */
function fillPreviewCounts(kind){ return kind !== 'essentials'; }
function fillPreviewLeft(values){
  const v = values || {};
  return Object.keys(v).filter(k => !String(v[k] == null ? '' : v[k]).trim()).length;
}
function fillPreviewPaneHtml(n){
  return `<div style="display:flex;flex-direction:column;gap:6px;min-width:0">
    <span style="font-size:var(--t-micro);font-weight:var(--w-strong);color:var(--color-neutral-600)">${
      esc(i18t('tf_preview_cap'))}<span id="tf-preview-left">${n ? ' \u00b7 ' + esc(i18tn('tf_preview_left', n, { n })) : ''}</span></span>
    ${''/* IT SCROLLS, AND NOTHING IN IT IS TYPEABLE. Those were one problem.
           docBody draws a draft's blanks as REAL inputs, so this column was
           first made `inert` with pointer-events:none — which stopped the
           reader scrolling it as well, because a subtree the browser will not
           hit-test cannot take a wheel or a scrollbar drag either. MEASURED at
           the parent: 1,758px of agreement in a 320px box and a real wheel
           moving it 0px, which is what Young reported on 18 Sep 2026.
           They are refused where they are DRAWN now — docBody gives a
           preview's blanks `readonly tabindex="-1"`, which is not the same as
           disabled and the difference is this whole screen (see the note
           there). Nothing has to be covered, so the box keeps no pointer rule
           of its own: it is a paper you read, select from and scroll. */}
    <div id="tf-preview" class="doc-surface hati-doc" style="flex:1;min-height:0;max-height:52vh;overflow:auto;
      background:var(--color-doc-warm);border:1px solid var(--color-doc-warm-line);border-radius:0;
      padding:18px 22px;font-size:13px;user-select:text"></div></div>`;
}
Object.assign(window,{FILL_PREVIEW_MIN_W,fillPreviewFits,fillPreviewContract,fillPreviewHtml,fillPreviewLeft,fillPreviewCounts,
  fillPreviewPaint,fillPreviewKeyOf,fillPreviewLight,fillPreviewWire,fillPreviewPaneHtml});
