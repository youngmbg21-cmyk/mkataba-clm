/* f1285 — THE OWNER'S BUG SWEEP, B-5 TO B-20 (29 Nov 2026: "Merge it then fix the rest of the bugs").
   B-5   a door asking for the paper puts a page standing in the middle away (pdOpenOnHome leaveMid / 'open'; hbStripBring)
   B-9   a signed contract's stage line lights nothing before Live (dossierRowStage)
   B-10  a handover pack is said as one: the mail's subject and line, the colleague's row, a Read the handover pack press
   B-12  a finding our redline met is answered in the Clauses tab's one reading too (stkReview → pd2PointRedlineOf)
   B-16  a bell row's wait is read (ndAlAge)
   B-18  the highlight bar never covers a heading (_negoBarHidesHead)
   B-19  an unanswered space is amber on the negotiated paper (pd2NegoSpacesPaint); a plain-text contract keeps its
         empty lines between clauses (negoTextKeepsGaps)
   B-20  the Handbook reads one and many as one word (hbkStem in hbkFind) */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const PD = read('js/paperdesk.js');

test('f1285 B-9 once signed, every stage before Live is behind the contract', () => {
  const STAGE_OF = { look: 'nego', fill: 'fill', signer: 'sign', late: 'live' };
  const f = new Function('DOSSIER_STAGE_OF', fn(PD, 'dossierRowStage') + '; return dossierRowStage;')(STAGE_OF);
  assert.equal(f('look', 'live'), 'live', 'a please-look on a signed contract is the live contract\'s work');
  assert.equal(f('look', 'fill'), 'nego', 'before signing the stage is the kind\'s own');
  assert.equal(f('nothing', 'fill'), 'fill');
  const dof = fn(PD, 'dossierOf');
  assert.match(dof, /dossierRowStage\(r\.kind, now\)/);
  assert.doesNotMatch(PD.replace(/function dossierRowStage[^\n]*\n/, ''), /DOSSIER_STAGE_OF\[r\.kind\]/, 'every row reads its stage through the one function');
});

test('f1285 B-10 the handover pack is said as one, in the mail, on the record and on the colleague\'s row', () => {
  const SM = require('../js/sharemail.js');
  const t = (k, v) => k + (v ? ' ' + JSON.stringify(v) : '');
  const M = SM.passMailOf({ t, sender: 'Amina Otieno', ref: 'MK-B1', cName: 'Supply', note: 'Who does what …', what: 'handover', fromJambo: true });
  assert.match(M.subject, /^mail_pass_subject_handover/);
  assert.ok(M.parts.some(p => /mail_pass_line_handover/.test(p.t)));
  const J = SM.passMailOf({ t, sender: 'Amina', ref: 'MK-B1', fromJambo: true });
  assert.match(J.subject, /^mail_pass_subject_jambo/, 'a summary that is not a pack keeps its own subject');
  const S = read('server/server.js');
  assert.match(S, /const what = b\.what === 'handover' \? 'handover' : null;/);
  assert.match(S, /stamp: what \? \{ review, what \} : \{ review \}/);
  assert.match(read('js/copilotacts.js'), /caPassSend\(c, p, note, \{ door: 'jambo', fromJambo: true, what: 'handover' \}\)/);
  assert.match(read('js/views/home.js'), /handover:!!\(a\.stamp&&a\.stamp\.what==='handover'\)/);
  assert.match(read('js/views/inspector.js'), /it\.handover \? 'ins_need_look_handover'/);
  assert.match(read('js/app.js'), /a\.stamp&&a\.stamp\.what==='handover'\?'al_look_handover'/);
  assert.match(PD, /data-pd-ho-read=/, 'the colleague\'s card reads the pack whole');
  assert.match(PD, /window\.caCmdAct\('handover'/);
  const I = read('js/i18n.js');
  for (const k of ['ins_need_look_handover', 'al_look_handover', 'pd_ho_read', 'mail_pass_subject_handover', 'mail_pass_line_handover'])
    assert.equal((I.match(new RegExp('\\n    ' + k + ':', 'g')) || []).length, 2, k + ' in both books');
});

test('f1285 B-12 the Clauses tab\'s one reading answers a finding our redline met; the papers keep it to draw the line', () => {
  const BD = read('js/views/breakdown.js');
  const rv = fn(BD, 'stkReview');
  assert.match(rv, /!ctx\.keepMet && c && typeof window\.pd2PointRedlineOf === 'function'/);
  assert.match(rv, /p\.done = \{ met: true/);
  assert.match(fn(PD, 'pd2ClausePoints'), /keepMet: true/);
  assert.match(fn(BD, 'stkCardHtml'), /p\.done && p\.done\.met\) \? `<span class="stk-mk is-done\$\{p\.done\.agreed \? ' is-agreed' : ' is-red'\}">/);     /* RE-POINTED 30 Nov 2026 (f1342); 1 Dec 2026 is-agreed (f1365 G2-3) */
  assert.match(PD, /Object\.assign\(window, \{[^\n]*\bpd2PointRedlineOf\b/);
});

test('f1285 B-16 a bell row\'s wait is read the way the checklist\'s rows read theirs', () => {
  const C = read('js/views/counter.js');
  const f = new Function('ND_AL_WAITS', 'ND_AL_KIND', '_ndAge', 'getContract', 'ndWaitedDays', fn(C, 'ndAlAge') + '; return ndAlAge;')(
    ['approval', 'details'], { approval: 'approval', details: 'details' }, () => 3, id => (id === 'MK-1' ? { id } : null), (c, it) => (it.kind === 'approval' ? 0 : 5));
  assert.equal(f({ kind: 'approval', id: 'MK-1' }), 0, 'made today: "today", never blank');
  assert.equal(f({ kind: 'details', id: 'MK-1' }), 5);
  assert.equal(f({ kind: 'approval', at: '2026-01-01' }), 3, 'a row carrying its own time reads it');
  assert.equal(f({ kind: 'renewal', id: 'MK-1' }), null, 'a kind that does not wait says nothing');
  assert.match(C, /age: lateBy != null \? lateBy : ndAlAge\(a\)/);
});

test('f1285 B-18 the highlight bar hangs under the words where above them it would cover a heading', () => {
  const N = read('js/views/negotiation.js');
  const a = fn(N, '_negoAnchor');
  assert.match(a, /_negoBarHidesHead\(l, t, w, h\) && rect\.bottom \+ 8 \+ h <= window\.innerHeight - pad\) t = rect\.bottom \+ 8;/);
  assert.match(fn(N, '_negoBarHidesHead'), /NEGO_BAR_HEADS/);
});

test('f1285 B-19 the negotiated paper marks an unanswered space amber; Fill in takes the marks back first', () => {
  const sp = fn(PD, 'pd2NegoSpacesPaint');
  assert.match(sp, /pd2NegoSeq\(r\)/, 'the one walk of a clause\'s spaces');
  assert.match(sp, /sp\.className = 'up-blank'/, 'the plain paper\'s own amber dress');
  assert.match(sp, /pd2FillOn\(c\.id\)/);
  assert.match(sp, /isUpload\(c\)\)/, 'never on their paper: an upload\'s spaces are theirs to fill (upload-blanks-verify 1c, 6a)');
  assert.match(fn(PD, 'pd2NegoMark'), /pd2NegoSpacesClear\(cv\);/);
  assert.match(fn(PD, 'pd2NotesPaint'), /pd2NegoSpacesPaint\(c, cv\)/);
});

test('f1285 B-19 a plain-text contract keeps the empty line between its clauses when it is saved', () => {
  const N = read('js/negotiation.js');
  assert.match(fn(N, 'negoCommitBody'), /text = negoTextKeepsGaps\(c\.redlineText, body, text\);/);
  const doc = { createElement: () => { const el = { set innerHTML(h){ el._h = h; }, querySelectorAll: () => [...String(el._h).matchAll(/<h2 data-clause-id="[^"]+">([^<]+)<\/h2>/g)].map(m => ({ textContent: m[1] })) }; return el; } };
  doc.implementation = { createHTMLDocument: () => doc };   /* the reader parses inertly (FE20-3, 30 Nov 2026): the same stand-in */
  const f = new Function('document', fn(N, 'negoTextKeepsGaps') + '; return negoTextKeepsGaps;')(doc);
  const was = '1. Supply\nThe Supplier [Name] supplies.\n\n2. Payment\nPays in 30 days.';
  const body = '<h2 data-clause-id="a">1. Supply</h2><p>x</p><h2 data-clause-id="b">2. Payment</h2><p>y</p>';
  assert.equal(f(was, body, '1. Supply\nThe Supplier Nandi supplies.\n2. Payment\nPays in 30 days.'), '1. Supply\nThe Supplier Nandi supplies.\n\n2. Payment\nPays in 30 days.');
  assert.equal(f('1. Supply\nA.\n2. Payment\nB.', body, '1. Supply\nA.\n2. Payment\nB.'), '1. Supply\nA.\n2. Payment\nB.', 'none added where the words had none');
});

test('f1285 B-20 the Handbook finds a chapter in either number', () => {
  const H = require('../js/handbook.js');
  assert.equal((H.hbkFind('how do I add a duty', 'en') || {}).k, (H.hbkFind('how do I see my duties', 'en') || {}).k);
  assert.ok(H.hbkFind('how do I add a duty', 'en'), 'a duty → the duties chapter');
  assert.ok(H.hbkFind('how do I create a template', 'en'), 'a template → the templates chapter');
  assert.ok(H.hbkFind('how do I add an obligation', 'en'));
});

test('f1285 B-5 a door asking for the paper puts a page standing in the middle away', () => {
  const oh = fn(PD, 'pdOpenOnHome');
  assert.match(oh, /const leave = \(asked === 'open' \|\| !!\(o && o\.leaveMid\)\) && typeof pdMidUp === 'function' && pdMidUp\(\);/);
  assert.match(read('js/copilotacts.js'), /document: c => \(c && typeof pdOpenOnHome === 'function'\) \? pdOpenOnHome\(c\.id, 'copilot', \{ leaveMid: true \}\)/);
  assert.match(fn(read('js/views/boardstrip.js'), 'hbStripBring'), /!mid && typeof window\.pdMidUp === 'function' && window\.pdMidUp\(\)/);
});

test('f1285 B-6 a page over a contract is a step of the Back trail: noted, named, reopened, dropped when closed', () => {
  const C = read('js/views/counter.js');
  const split = new Function('DK_MID_OPEN', fn(C, 'dkMidSplit') + '; return dkMidSplit;')({ obs: 1, kt: 1, hist: 1, where: 1 });
  assert.deepEqual(split('m:obs:MK-B1'), { kind: 'obs', id: 'MK-B1' });
  assert.equal(split('m:brief:MK-B1'), null, 'only the pages Back can reopen by their own door');
  assert.equal(split('c:MK-B1'), null);
  assert.match(C, /const nk = deskTrailKeyNow\(k\) \|\| \(dkHomeHere\(\) \? 'home' : null\);/, 'the trail notes the page over the contract');
  assert.match(fn(C, 'deskTabOpen'), /if \(dkMidSplit\(k\)\) return dkMidReopen\(k\);/);
  assert.match(fn(C, 'deskTabLabel'), /DK_MID_WORD\[s\.kind\]/);
  const back = fn(C, 'deskGoBack');
  assert.ok(back.indexOf("tk.startsWith('m:')") > 0 && back.indexOf("tk.startsWith('m:')") < back.indexOf("window.pdMidClose()) return true;"), '‹ on such a step goes to the step before it');
  assert.match(fn(PD, 'pdMidClose'), /dkTrailDropMid\('m:' \+ _pdMid\.key\)/, 'closed on purpose, it leaves the trail');
  assert.match(fn(PD, 'pdMidOn'), /deskTabsSync\(\)/, 'opened over a contract already on screen, it is noted');
  assert.match(fn(C, 'dkMidReopen'), /pdMidFromClear\(\)/);
});
