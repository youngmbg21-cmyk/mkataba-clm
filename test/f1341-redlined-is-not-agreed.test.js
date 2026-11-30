'use strict';
/* f1341 — REDLINED IS NOT AGREED (owner, 30 Nov 2026: "in clean it should only show a green checkmark when the redline has
   been approved by both parties. If not, maybe write next to the header of the notes something like addressed or
   redlined"; "build it and merge to main").
   (1) ONE reading of how far a met note got (pd2MetOf): our redline not yet agreed = "Redlined", steel, no tick, says
       whether it was sent; agreed by both sides = "Agreed", the green tick.
   (2) The Clean paper's standards ask the same one check the redlined paper asks (pd2StdRedlineOf): a missing standard
       our redline adds is no longer "Not in the contract · Add our clauses"; it stands by its redline and says Redlined.
   (3) The Clean paper's groups draw it as the redlined paper does: ring or tick, and the head's badge Redlined / Agreed.
   (4) A note standing on a whole inserted clause belongs to that clause's row, never the row before it
       (owner-reported: the Data protection note stood under "PAYMENT TERMS").
   (5) The Clauses tab says the same words.
   WHO MUST NOT: a Viewer gets no door on a met note (met notes carry none); the other side's copy (Their view) carries
   none of our notes (pd2RedAnswers' own wall, f1037 (5)). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const PD = strip(R('js/paperdesk.js')), BD = strip(R('js/views/breakdown.js')), H = R('index.html'), I18N = R('js/i18n.js');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); return src.slice(i, src.indexOf('\n}', i) + 2); };

const WORDS = { pd2_rn_bd_red: 'Redlined', pd2_rn_bd_agreed: 'Agreed', pd2_rn_adds: 'Your redline adds it', pd2_rn_changes: 'Your redline changes it',
  pd2_rn_agreed_both: 'Agreed by both sides', pd2_rn_unsent: 'not yet sent', pd2_rn_sent: 'sent, awaiting their response',
  pd2_rn_std: '{name} · our position', pd2_std_own: 'Our standards', pd2_std_missing_h: 'Not in the contract', pd2_std_missing_w: 'w',
  pd2_std_add: 'Add our clauses', pd2_std_differs: 'Differs', pd2_std_redline: 'Draft', pd2_g_more: '+{n} more', pd2_g_less: 'Show less' };
function world(){
  const _pdT = (k, v) => String(WORDS[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  const env = { _pdE: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), _pdT, _pdTn: _pdT,
    CSS: { escape: s => String(s) }, canEdit: () => true, negoExecuted: () => false, pbVerdictWords: v => v.position || '',
    negoUnsentAsks: () => [{ id: 'p1' }], pd2ActsFor: a => a || '', _pdTab: 'copilot', _pd2Unfolded: new Set(), _pd2Shut: new Set(),
    Node: { DOCUMENT_POSITION_FOLLOWING: 4 } };
  const names = ['pd2MetOf', 'pd2UnsentOf', 'pd2StdRedlineOf', 'pd2RowOfNode', 'pd2MetIcon', 'pd2StdNotes', 'pd2GroupHtml'];
  const body = names.map(n => fn(PD, n)).join('\n') + '\nreturn {' + names.join(',') + '};';
  return new Function(...Object.keys(env), body)(...Object.values(env));
}
const contract = status => ({ id: 'k', negotiation: {}, playbook: { verdicts: [
    { category: 'Payment terms', status: 'missing', position: 'Pay in 30 days' },
    { category: 'Data protection', status: 'missing', position: 'GDPR clause' },
    { category: 'Insurance', status: 'missing', position: 'Cover' }] },
  changes: [
    { id: 'p1', authorSide: 'owner', status, clauseId: 'c1', note: 'Playbook — Payment terms', oldText: '', newText: 'The Buyer shall pay within thirty days.' },
    { id: 'p2', authorSide: 'owner', status: 'pending', clauseId: 'c2', note: 'Playbook — Data protection', oldText: '', newText: 'GDPR.' },
    { id: 'x', authorSide: 'counterparty', status: 'pending', clauseId: 'c3', note: 'Playbook — Insurance' }] });

test('f1341 (1) one reading: Redlined until both sides agree, then Agreed', () => {
  const W = world(), uns = new Set(['p1']);
  const r = W.pd2MetOf({ id: 'p1', status: 'pending' }, true, uns);
  assert.deepEqual([r.agreed, r.tone, r.lead, r.state], [false, 'red', 'Your redline adds it', 'not yet sent']);
  assert.equal(W.pd2MetOf({ id: 'p9', status: 'pending' }, false, uns).state, 'sent, awaiting their response');
  assert.equal(W.pd2MetOf({ id: 'p9', status: 'pending' }, false, uns).lead, 'Your redline changes it');
  const a = W.pd2MetOf({ id: 'p1', status: 'accepted' }, true, uns);
  assert.deepEqual([a.agreed, a.tone, a.lead, a.state], [true, 'done', 'Agreed by both sides', '']);
  assert.match(W.pd2MetIcon(r), /pd2-rn-ring/); assert.doesNotMatch(W.pd2MetIcon(r), /pd2-rn-tick/);
  assert.match(W.pd2MetIcon(a), /pd2-rn-tick/);
});

test('f1341 (2) the Clean paper: a missing standard our redline adds is no longer "Not in the contract"', () => {
  const W = world();
  const N = W.pd2StdNotes(contract('pending'));
  const box = N.find(n => n.tone === 'miss');
  assert.ok(box, 'a standard nobody redlined is still missing');
  assert.equal(box.k, 'Insurance', 'their redline never answers ours; only Insurance stays missing');
  const pay = N.find(n => n.k === 'Payment terms · our position');
  assert.ok(pay && pay.met, 'Payment terms stands as met');
  assert.equal(pay.met.tone, 'red'); assert.equal(pay.met.lead, 'Your redline adds it');
  assert.equal(pay.acts, undefined, 'no door to draft it again');
  assert.match(pay.at.sel, /data-nego-card-anchor~="p1"/, 'by its redline');
  const agreed = W.pd2StdNotes(contract('accepted')).find(n => n.k === 'Payment terms · our position');
  assert.equal(agreed.met.tone, 'done', 'agreed by both sides: the tick');
  const turned = W.pd2StdNotes(contract('rejected'));
  assert.match(turned.find(n => n.tone === 'miss').k, /Payment terms/, 'turned down: missing again');
});

test('f1341 (3) the Clean paper\'s group: ring and Redlined, tick and Agreed', () => {
  const W = world();
  const met = s => W.pd2MetOf({ id: 'p1', status: s }, true, new Set());
  const g = s => ({ at: 3, cid: 'k', label: 'Data protection', items: [{ tone: 'fact', met: met(s), kind: s === 'accepted' ? 'done' : 'red', k: 'Data protection · our position' }] });
  const red = W.pd2GroupHtml(g('pending'), 0), ok = W.pd2GroupHtml(g('accepted'), 0);
  assert.match(red, /pd2-mn pd2-mg is-red/); assert.match(red, /<span class="pd2-rn-bd is-red">Redlined<\/span>/);
  assert.match(red, /pd2-rn-ring/); assert.doesNotMatch(red, /pd2-rn-tick/);
  assert.match(ok, /pd2-mn pd2-mg is-done/); assert.match(ok, /<span class="pd2-rn-bd is-done">Agreed<\/span>/);
  assert.match(ok, /pd2-rn-tick[\s\S]*Agreed by both sides/);
  const mixed = { at: 3, cid: 'k', label: 'X', items: [g('pending').items[0], { tone: 'owe', k: 'Open one' }] };
  assert.doesNotMatch(W.pd2GroupHtml(mixed, 0), /pd2-rn-bd/, 'a group with an open note keeps its plain head');
  assert.ok(H.includes('.pd2-rn-bd.is-red{background:var(--st-steel-bg);color:var(--st-steel-fg)}'));
  assert.ok(H.includes('.pd2-rn-ring{'));
});

test('f1341 (4) a note on a whole inserted clause belongs to that clause\'s row, not the row before', () => {
  const W = world();
  /* rows: 0 Payment terms heading (inside section A), 1 Data protection heading (inside section B) */
  const mk = () => ({ contains(n){ return n === this; }, compareDocumentPosition(){ return 0; } });
  const hA = mk(), hB = mk();
  const secB = { contains: n => n === hB };
  hA.compareDocumentPosition = n => n === secB ? 4 : 0;     /* section B follows heading A */
  hB.compareDocumentPosition = n => n === secB ? 8 : 0;     /* section B contains heading B: not "following" */
  assert.equal(W.pd2RowOfNode([{ el: hA }, { el: hB }], secB), 1);
  assert.equal(W.pd2RowOfNode([{ el: hA }, { el: hB }], hB), 1);
  assert.match(fn(PD, 'pd2Groups'), /const rowOf = node => pd2RowOfNode\(rows, node\);/);
  assert.match(fn(PD, 'pd2RedBlocks'), /const rowOf = node => pd2RowOfNode\(rows, node\);/);
});

test('f1341 (5) the redlined paper and the Clauses tab say the same', () => {
  assert.match(fn(PD, 'pd2RedStdAnswers'), /const metBy = pd2StdRedlineOf\(c\);/);
  assert.match(fn(PD, 'pd2RedGroupHtml'), /g\.items\.some\(x => x\.tone === 'red'\) \? 'red' : 'done'/);
  assert.match(PD, /const isOpen = n => n\.tone !== 'done' && n\.tone !== 'red';/);
  assert.match(BD, /p\.done = \{ met: true, redline: String\(ch\.id \|\| ''\), agreed: ch\.status === 'accepted' \}/);
  assert.match(fn(BD, 'stkCardHtml'), /i18t\(p\.done\.agreed \? 'pd2_rn_bd_agreed' : 'pd2_rn_bd_red'\)/);
  for (const k of ['pd2_rn_bd_red', 'pd2_rn_bd_agreed', 'pd2_rn_adds', 'pd2_rn_changes', 'pd2_rn_agreed_both'])
    assert.equal((I18N.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length, 2, k + ' in both books');
});
