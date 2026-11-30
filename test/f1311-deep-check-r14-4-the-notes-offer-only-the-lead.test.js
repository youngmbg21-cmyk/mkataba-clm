'use strict';
/* f1311 — DEEP CHECK ROUND 14, R14-4 (30 Nov 2026).
   THE PROMISE: ANSWERING THEM IS THE LEAD'S ACT (negoMayAnswer, THE ONE DESK: "WORK GOES ONLY TO WHO CAN DO IT"; NO
   BUTTON YOU CANNOT USE). The changes column already holds Accept · Reject · Counter off a contributor and a desk
   reader (rlActorHeld); the server refuses their answer (theirAnswersTouched).
   THE FAULT: the notes beside the redlined paper (pd2RedNotes) offer "Reject · hold yours" — and, where a figure is
   read, "Counter at …" — on the other side's asks to anybody who may act at all: with the desk rule on, a desk reader
   and a contributor are shown them too. Reject presses a row button they are not drawn (a dead button), and a desk
   reader's Counter is refused by the funnel. Red on origin/main. (3) pins that the lead keeps them. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const PD = fs.readFileSync(path.join(__dirname, '..', 'js', 'paperdesk.js'), 'utf8');
function fnSrc(src, name){
  const at = src.search(new RegExp('function\\s+' + name + '\\s*\\('));
  if (at < 0) return '';
  const open = src.indexOf('{', src.indexOf(')', at));
  let d = 0;
  for (let i = open; i < src.length; i++){
    if (src[i] === '{') d++;
    else if (src[i] === '}' && --d === 0) return src.slice(at, i + 1);
  }
  return '';
}
const BODY =
  '<h2>4. Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>6. Liability</h2><p>Liability is capped at the fees paid in the preceding twelve months.</p>';
const LEAD = { id: 'u_wanjiru', name: 'Wanjiru Kamau', role: 'legal', email: 'wanjiru@example.test' };
const HELP = { id: 'u_otieno', name: 'Otieno Ouma', role: 'legal', email: 'otieno@example.test' };
const DAN  = { id: 'u_dan', name: 'Daniel Kiptoo', role: 'legal', email: 'daniel@example.test' };
const EVERYONE = [LEAD, HELP, DAN];

function world(user){
  const w = buildWorld({ user, negotiationView: true });
  w.win.state = { settings: { deskRule: { on: true } }, contracts: [], activeId: null };
  w.win.getUsers = () => EVERYONE;
  w.win.userById = id => EVERYONE.find(u => u.id === id) || null;
  w.win.saveSettings = () => {}; w.win.persist = () => {}; w.win.saveContract = () => {};
  w.win.eval(`var _pdE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    var _pdT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
    var _pdTn = (k, n, v) => (typeof i18tn === 'function') ? i18tn(k, n, v) : k;
    var PORTAL_MODE = false;
    if (typeof CSS === "undefined") var CSS = { escape: s => String(s).replace(/["\\\\]/g, "\\\\$&") };`);
  w.win.eval(['pd2ActsFor', 'pd2RedNotes'].map(n => fnSrc(PD, n)).join('\n'));
  return w;
}
const clause = (win, c, num) => win.negoClauseList(c).find(x => String(x.num) === String(num));

async function setUp(){
  const asLead = world(LEAD);
  const c = { id: 'MK-R144', name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
    status: 'Under Review', folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], value: 1000000, redlineText: BODY, format: 'rich' };
  assert.ok(await asLead.win.negoEditClause(c, clause(asLead.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within forty-five (45) days.</p>', { side: 'owner', summary: 'ours' }));
  asLead.win.deskAddContributor(c, HELP);
  assert.ok(await asLead.win.negoEditClause(c, clause(asLead.win, c, 6).clauseId,
    '<p>Liability is capped at 50% of the fees paid in the preceding twelve months.</p>',
    { side: 'counterparty', author: 'Erik Lindqvist', via: 'their link', summary: 'their ask' }));
  return c;
}
function notesFor(user, c){
  const w = world(user);
  const cv = w.win.document.createElement('div');
  cv.innerHTML = w.win.redlineDocHtml(c, { side: 'owner', readonly: true });
  w.win.document.body.appendChild(cv);
  const L = w.win.pd2RedNotes(c, cv).filter(n => n.tone === 'ask');
  assert.ok(L.length, 'set-up: their ask is noted beside the paper');
  return L.map(n => w.win.pd2ActsFor(n.acts)).join(' ');
}

test('R14-4 (1) a desk reader is shown their ask, with no Reject or Counter to press', async () => {
  const c = await setUp();
  const acts = notesFor(DAN, c);
  assert.ok(!/data-nego-reject|data-rl-1p-counter/.test(acts), 'no answer offered to a desk reader: ' + acts);
});

test('R14-4 (2) a contributor is shown their ask, with no Reject (the row\'s own is not drawn for them)', async () => {
  const c = await setUp();
  const acts = notesFor(HELP, c);
  assert.ok(!/data-nego-reject/.test(acts), 'no Reject offered to a contributor: ' + acts);
});

test('R14-4 (3) the lead keeps Reject', async () => {
  const c = await setUp();
  assert.match(notesFor(LEAD, c), /data-nego-reject/);
});
