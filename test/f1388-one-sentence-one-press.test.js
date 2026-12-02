/* f1388 — ONE SENTENCE, ONE PRESS; OWED BOXES AMBER; A SHORT ANSWER, THEN THE PRESSES (owner, 1 Dec 2026, items 1, 2
   and 4 of the drafting round, each drawn and picked: "One sentence, one press", "Amber owed boxes" option A, "A short
   answer, then the presses" the Legora + Stripe way).
     1 · a drafting sentence in ANY Jambo box opens the one form by the one reader the form's own box uses (jamboDraftGo
         in jamboPageGo; the Board's box skips the brain for it); "2M shillings" and "Ksh 500k" read as KES
     2 · Jambo reads the stream (draftStreamFor): the words, the party's last stream, the paper's own, the only one; two
         alike = both suggested, none picked; a stream the reader may not use = named with Ask an admin, never picked;
         a private stream not theirs = never named; the party's own name says who, never what
     3 · the sheet: Filed in and Who else under the other company (naRowsUp), Who else open; Ask an admin is the one ask
         record (stAskDirect 'me:stream:<id>'); words in both books
     4 · owed boxes amber on the four drawn sheets; a box without hint words only goes down (test/hint-known.json)
     5 · a freight paper's suggested plan is a service, not a sale
     6 · the presses: up to three doors, each checked as a goto is (aiGotoOf — another stream's contract is no door),
         a label or none; up to three next questions; the rule word for word on both hosts; drawn by the one turn builder
   WHO MUST NOT: a Viewer typing "draft …" (draftWallToast, never the form); a door onto a contract outside the reader's
   streams (dropped on the server); a private stream's name (never read); a door that sends or signs (none: a door is a
   place, gone to on a press). AT THE PARENT every check fails. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CA = R('js/copilotacts.js'), DR = R('js/draft.js'), WZ = R('js/wizard.js'), IG = R('js/views/intelligence.js');
const CMP = R('js/components.js'), AI = R('js/ai.js'), SRV = R('server/server.js'), I18 = R('js/i18n.js'), PD = R('js/paperdesk.js');
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 2); };

/* draft.js and caDraftWords, run for real */
function reader(home){
  const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), i18tn: (k, n) => k + ':' + n, jxCurrency: () => home || 'KES' };
  W.window = W; vm.createContext(W);
  vm.runInContext('var caDraftWords = ' + fnBody(CA, 'caDraftWords').replace('function caDraftWords', 'function'), W);
  vm.runInContext(DR, W);
  return W;
}

describe('f1388 (1) a drafting sentence opens the one form from any box', () => {
  test('jamboPageGo asks jamboDraftGo first; it reads by caDraftAgain, a Viewer gets the wall', () => {
    const go = strip(fnBody(CA, 'jamboPageGo'));
    assert.match(go, /^function jamboPageGo\(q\)\{\s*if \(jamboDraftGo\(q\)\) return true;/);
    const d = strip(fnBody(CA, 'jamboDraftGo'));
    assert.match(d, /!canEdit\(\)\)\{ if \(typeof draftWallToast === 'function'\) draftWallToast\(\); return true; \}/, 'a Viewer: the wall, never the form');
    assert.match(d, /caDraftAgain\(q\)/, 'the form\'s own reader');
    assert.match(strip(fnBody(CA, 'jamboDraftAsk')), /JB_DRAFT_NOT\.test\(t\)/, '"make sure" is no draft');
  });
  test('the Board\'s box and every page tab skip the brain for a drafting sentence', () => {
    const f = strip(fnBody(IG, 'intelAsk'));
    assert.match(f, /const draftAsk=!!\(opts&&opts\.typed&&typeof window\.jamboDraftAsk==='function'&&jamboDraftAsk\(q\)\);/);
    for (const k of ['jamboPageGo(q)', 'igBoardTalkAsk(q)', 'igPageTalkAsk(q)'])
      assert.match(f, new RegExp('opts\\.typed&&!draftAsk&&[^\\n]*' + k.replace(/[()]/g, '\\$&')), k);
  });
  /* RE-POINTED 2 Dec 2026 (user testing round 5, f1398: "KES 3.5 million" was stored as SEK): an amount in another
     currency is put in WITH its currency, and the new contract is stamped in it — never dropped, never turned */
  test('Kenya\'s money words read as KES; another currency is put in with its own currency', () => {
    const W = reader('KES');
    const v = q => (W.draftWordsRead(q).find(f => f.k === 'value') || {}).put;
    assert.deepEqual({ ...v('worth 2M shillings') }, { value: '2000000', currency: 'KES' });
    assert.deepEqual({ ...v('Ksh 500k deal') }, { value: '500000', currency: 'KES' });
    assert.deepEqual({ ...v('for 3,000,000 kshs') }, { value: '3000000', currency: 'KES' });
    assert.deepEqual({ ...v('worth 5M sek') }, { value: '5000000', currency: 'SEK' }, 'SEK in a KES workspace keeps SEK');
    assert.deepEqual({ ...reader('SEK').draftWordsRead('worth 5M sek').find(f => f.k === 'value').put }, { value: '5000000', currency: 'SEK' });
  });
});

describe('f1388 (2) Jambo reads the stream, never guesses', () => {
  const W = reader('KES');
  const S = [['proc', 'Procurement & Raw Materials'], ['log', 'Logistics'], ['tr', 'Transportation'], ['sales', 'Sales & Route-to-Market'], ['hotel', 'Hotel']]
    .map(([id, name]) => ({ id, name, may: true }));
  const read = (q, o) => JSON.parse(JSON.stringify(W.draftStreamFor(q, Object.assign({ streams: S }, o || {}))));
  test('the words: one ahead is picked, said with the words', () => {
    assert.deepEqual(read('draft a supply contract for raw materials'), { pick: 'proc', why: 'words', quote: 'raw, materials', both: [], wall: null });
  });
  test('two alike: both suggested, none picked', () => {
    const r = read('draft a contract with juno limited for transport management', { party: 'juno limited' });
    assert.equal(r.pick, ''); assert.deepEqual(r.both.sort(), ['log', 'tr']);
  });
  test('the stream the reader may not use is named, never picked', () => {
    const r = read('draft a haulage contract', { streams: S.map(x => x.id === 'log' ? { ...x, may: false } : x) });
    assert.equal(r.pick, ''); assert.equal(r.wall, 'log');
  });
  test('a private stream not theirs is never read', () => {
    assert.equal(W.draftStreamFor('draft a hotel booking', { streams: [{ id: 'hotel', name: 'Hotel', may: false, priv: true }] }), null);
  });
  test('the party\'s own name says who, never what', () => {
    const r = read('draft an agreement with Kenya Logistics Ltd', { party: 'Kenya Logistics Ltd', paper: 'proc' });
    assert.equal(r.pick, 'proc'); assert.equal(r.why, 'paper');
  });
  test('then the party\'s last stream, the paper\'s own, the only one', () => {
    assert.equal(read('draft a contract', { lastWith: 'sales', paper: 'proc' }).why, 'party');
    assert.equal(read('draft a contract', { paper: 'proc' }).why, 'paper');
    assert.equal(read('draft a contract', { streams: [S[0], { ...S[1], may: false }] }).why, 'only');
  });
});

describe('f1388 (3) the sheet: two rows up, Ask an admin, both books', () => {
  test('Filed in and Who else go under the other company after the paper is drawn; parked before', () => {
    const pick = WZ.slice(WZ.indexOf('const pick=(kind,id,prefill)=>{'), WZ.indexOf('const pick=(kind,id,prefill)=>{') + 3000);
    assert.ok(pick.indexOf('naRowsPark();') < pick.indexOf('wizardFormMount('), 'parked before the host is rewritten');
    assert.match(pick, /naStreamAsk\(host\);\s*naRowsUp\(\);/);
    assert.match(WZ, /naCarryKey\(bx\.id\)==='counterparty'/);
    assert.match(WZ, /pp\.setAttribute\('open',''\)/, 'Who else stands open');
  });
  test('Ask an admin is the one ask record, about that stream', () => {
    assert.match(WZ, /stAskDirect\('me:stream:'\+id, i18t\('na_jb_stream_ask_what',\{ name:naStreamNameOf\(id\) \}\)/);
  });
  test('a person\'s press wins; Jambo picks once', () => {
    assert.match(WZ, /if\(jbStream&&jbStream\.pick&&!jbStreamUsed&&!streamPicked\)\{/);
  });
  test('every new word in both books', () => {
    for (const k of ['na_who_else', 'na_jb_stream_words', 'na_jb_stream_both', 'na_jb_stream_wall_a', 'na_jb_stream_ask', 'na_jb_stream_ask_what', 'hint_person_name', 'hint_eff_date', 'jb_show_more', 'jb_show_less'])
      assert.equal((I18.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length, 2, k);
  });
});

describe('f1388 (4) owed boxes amber, every box a hint', () => {
  test('the four drawn sheets mark what their main button refuses without', () => {
    assert.match(R('js/obligations.js'), /<textarea id="of-desc"[^>]*data-need="1" placeholder="\$\{E\(i18t\('hint_duty_desc'\)\)\}">/);
    assert.match(R('js/participants.js'), /id: 'pc-name'[^\n]*needAny: 'pc'/);
    assert.match(R('js/participants.js'), /id: 'pc-email'[^\n]*needAny: 'pc'/);
    assert.match(R('js/views/settings.js'), /const FLD_NEED=new Set\(\['tm-name','tm-email'\]\);/);
    /* RE-POINTED 2 Dec 2026 (#2: the browser told it is a new password) */
    assert.match(R('js/views/settings.js'), /<input id="tm-pass" type="password" autocomplete="new-password" data-need="1" class="need-empty"/);
    assert.match(PD, /data-kt="effDate" value="" data-ph="\$\{E\(_pdT\('hint_eff_date'\)\)\}"/);
    assert.match(strip(fnBody(CMP, 'lgpRowHtml')), /data-need="1"\$\{r\.needAny \?/);
  });
  test('a name OR an email: the group goes white once one is answered', () => {
    assert.match(strip(fnBody(CMP, 'needMark')), /const none = all\.every\(x => needIsEmpty/);
  });
  test('the boxes without hint words only go down', () => {
    const { scan } = require('./hint-scan');
    const known = JSON.parse(R('test/hint-known.json')), now = scan();
    for (const [f, n] of Object.entries(now)) assert.ok(n <= (known[f] || 0), f + ': ' + n + ' boxes without hint words, ' + (known[f] || 0) + ' known');
  });
});

describe('f1388 (5) a freight paper is a service', () => {
  test('freight, transport and storage are read before "distribution"', () => {
    const i = PD.indexOf("['service', /freight|logistic|transport|carrier|haul|courier|warehous|storage/]"), j = PD.indexOf("['sales', /sale|distribut");
    assert.ok(i > 0 && i < j);
  });
});

describe('f1388 (6) a short answer, then the presses', () => {
  let h, W, ai;
  before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
  after(async () => { if (h) await h.stop(); if (ai) await ai.stop(); });
  const ask = async (client, input) => {
    ai.reset(); ai.script([{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input }]);
    return client.json('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'what waits on me?' }] } });
  };
  test('the tool offers doors and next; the rule is said', async () => {
    const r = await ask(W.admin, { answer: 'ok' });
    const p = ai.calls[0].body.tools.find(t => t.name === 'deliver_answer').input_schema.properties;
    assert.ok(p.doors && p.next, 'doors and next offered');
    assert.match(JSON.stringify(ai.calls[0].body.system), /A SHORT ANSWER, THEN THE PRESSES/);
    assert.ok(r);
  });
  test('a door is kept only where the reader may stand; three at most; a label or none', async () => {
    const r = await ask(W.restricted, { answer: 'Two wait.', doors: [
      { label: 'Fill in MK-A2', door: { kind: 'contract', contractId: 'MK-A2', tab: 'fill' } },
      { label: 'Open MK-B2', door: { kind: 'contract', contractId: 'MK-B2' } },
      { door: { kind: 'contract', contractId: 'MK-A1' } },
      { label: 'One', door: { kind: 'contract', contractId: 'MK-A1' } }, { label: 'Two', door: { kind: 'contract', contractId: 'MK-A1' } }, { label: 'Three', door: { kind: 'contract', contractId: 'MK-A1' } }],
      next: ['Who signs it?', 'Who signs it?', 'Which end this year?', 'Any late duties?', 'A fourth?'] });
    const labels = (r.doors || []).map(d => d.label);
    assert.ok(labels.includes('Fill in MK-A2'), 'a door in reach');
    assert.ok(!labels.includes('Open MK-B2'), 'another stream\'s contract is no door');
    assert.equal(labels.length, 3, 'three at most');
    assert.ok((r.doors || []).every(d => d.label), 'no door without a label');
    assert.deepEqual(r.next, ['Who signs it?', 'Which end this year?', 'Any late duties?']);
  });
  test('the rule, word for word on both hosts', () => {
    const ruleOf = (src, re) => { const m = re.exec(src); return m ? m[1] : null; };
    const srv = ruleOf(SRV, /\nconst AI_PRESSES_RULE = '(.*?)';\n/), web = ruleOf(AI, /\nconst AI_PRESSES_RULE='(.*?)';\n/);
    assert.ok(srv && web && srv === web);
    assert.match(srv, /never sends, signs, approves or saves/);
  });
  test('the browser draws them in the one turn builder: the first black, a door only goes', () => {
    const t = strip(fnBody(CMP, 'jamboTurnHtml'));
    assert.match(t, /ui-btn ui-btn-sm\$\{k === 0 \? ' ui-btn-primary' : ''\}" data-jb-go=/);
    assert.match(t, /data-jb-ask=/);
    assert.match(strip(fnBody(AI, 'aiPressesOf')), /doors\.push\(\{ label, key:jbGoKeep\(a\) \}\);/, 'kept for a press, never gone to by itself');
  });
});

/* new-changes check G4, 1 Dec 2026: an answer opened with Show more stays open when the hosts draw the conversation
   again (A REDRAW KEEPS YOUR PLACE) — panel-watermark 11 found it folded back after a redraw */
describe('f1388 (G4) an opened answer survives a redraw', () => {
  test('the opening rides the message, and the turn is drawn open', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'components.js'), 'utf8');
    const t = strip(fnBody(src, 'jamboTurnHtml'));
    assert.match(t, /const mid = long \? jamboTurnOpenId\(m\) : 0, opened = !!mid && JB_OPENED\.has\(mid\);/);
    assert.match(t, /\$\{opened \? ' is-open' : ''\}/, 'drawn open');
    assert.match(src, /if \(open\) JB_OPENED\.add\(mid\); else JB_OPENED\.delete\(mid\);/, 'the press remembers it, and Show less forgets it');
  });
});
