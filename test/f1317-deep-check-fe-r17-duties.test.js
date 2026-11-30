/* f1317 — DEEP CHECK ROUND 17, FRESH EYES (a separate reviewer, 30 Nov 2026): duties and reminders.
   Run: node --test --test-reporter=spec test/f1317-deep-check-fe-r17-duties.test.js

   FE17-1  OUR PROMISES' ADMIN MAIL KEEPS THE STREAM WALL. runOurPromises fell back to EVERY admin (the held step's
           note, and the day-after note where nobody owns the duty), never asking whether they may open the contract's
           stream — so an admin a private stream does not name was mailed its name and the duty. runReminders already
           asks (adminsFor); now both read one helper (srvAdminsFor).
   FE17-2  A DEAL ON HOLD REMINDS NOBODY. A deal on hold (in dispute) stopped the chase, the preview, the late-promise
           note and their automatic reminders (R17-6), but still sent our own duty reminders (runOurPromises) and the
           colleague's reminders about their duty (runReminders).
   FE17-3  THE LATE-PROMISES NOTE SAYS THE FIRST CHASE'S DAY IN WORDS: it printed "2026-11-20".
   Each FAILS at the parent (origin/main 472d2c9b8). The days are built from today, so no answer depends on the day. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_A, FOLDER_B, plantContract } = require('./helpers');

const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DOC = '1. TERM\nThis Agreement runs for twelve (12) months.\n2. PAYMENT\nInvoices are payable within thirty (30) days.';
let h, W;
const sent = () => h.mail.sent.map(m => ({ to: m.to, subject: m.subject, text: m.text }));
const runOurs = () => W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { contracts: [], approvalRules: [] });
  /* FOLDER_B is private, naming the unrestricted colleague only — the admin is not named */
  const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(p.status, 200, p.text);
});
after(async () => { await h.stop(); });

test('FE17-1 our promises never mail an admin the private stream does not name (held note, nobody-owns note)', async () => {
  h.mail.reset();
  await plantContract(h, null, { ...fixtureContract('MK-FE1', 'Zanzibar Secret Supply', 'Kabras Sugar', FOLDER_B, 900000, 'Signed', DOC), hash: 'x',
    obligations: [
      { id: 'a1', desc: 'Pay the Zanzibar deposit', party: 'ours', due: day(-1), status: 'open' },
      { id: 'a2', desc: 'Ship the first Zanzibar batch', party: 'ours', due: day(3), status: 'open' },
      { id: 'a3', desc: 'Pay the Zanzibar balance', party: 'ours', due: day(0), status: 'open', after: 'a2' },
    ] });
  await runOurs();
  const leak = sent().filter(m => m.to === 'admin@example.co.ke' && /Zanzibar/.test(m.subject + m.text));
  assert.equal(leak.length, 0, 'an admin outside the private stream was mailed: ' + JSON.stringify(leak.map(m => m.subject)));
  const named = sent().filter(m => m.to === 'everything@example.co.ke' && /Zanzibar/.test(m.subject + m.text));
  assert.ok(named.length >= 1, 'nothing goes quieter: the stream\'s named person is told instead — ' + JSON.stringify(sent().map(m => m.to + ' ' + m.subject)));
});

test('FE17-2 a deal on hold sends no duty reminder — ours, nor the colleague watching theirs', async () => {
  h.mail.reset();
  const owner = W.users.unrestricted;
  await plantContract(h, null, { ...fixtureContract('MK-FE2', 'Disputed Mombasa Haulage', 'Kabras Sugar', FOLDER_A, 900000, 'Signed', DOC), hash: 'x',
    owner: { id: owner.id, name: owner.name }, counterpartyEmail: 'ops@kabras.example',
    hold: { at: new Date().toISOString(), by: 'Amina Otieno', why: 'In dispute' },
    obligations: [
      { id: 'b1', desc: 'Pay the Mombasa deposit', party: 'ours', due: day(7), status: 'open' },
      { id: 'b2', desc: 'Return the Mombasa trailers', party: 'ours', due: day(0), status: 'open', assignee: 'Unrestricted Legal' },
      { id: 'b3', desc: 'Deliver the Mombasa manifest', party: 'theirs', due: day(7), status: 'open', assignee: 'Unrestricted Legal' },
    ] });
  await runOurs();
  await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  await new Promise(r => setTimeout(r, 300));
  const hits = sent().filter(m => /Mombasa/.test(m.subject + m.text));
  assert.equal(hits.length, 0, 'a deal on hold reminded somebody: ' + JSON.stringify(hits.map(m => m.to + ' ' + m.subject)));
});

test('FE17-3 the late-promises note says the first chase\'s day in words, never "2026-11-20"', async () => {
  h.mail.reset();
  const owner = W.users.unrestricted;
  const first = day(-10);
  await plantContract(h, null, { ...fixtureContract('MK-FE3', 'Nakuru Stock Reporting', 'Kabras Sugar', FOLDER_A, 900000, 'Signed', DOC), hash: 'x',
    owner: { id: owner.id, name: owner.name }, counterpartyEmail: 'ops@kabras.example',
    obligations: [{ id: 'c1', desc: 'Send the Nakuru certificate', party: 'theirs', due: day(-20), status: 'open', chasedAt: first, chasedBy: 'Amina', chaseMailedAt: first }] });
  const out = await W.admin.json('/api/agents/late/run', { method: 'POST', body: {} });
  const m = sent().find(x => x.to === owner.email && /Nakuru/.test(x.text));
  assert.ok(m, 'the owner is told: ' + JSON.stringify(out));
  assert.match(m.text, /The first chase went on /);
  assert.ok(!m.text.includes(first), 'the day is written in computer form: ' + m.text);
  assert.doesNotMatch(m.text, /went on \d{4}-\d{2}-\d{2}/);
});

/* FE17-4  "REMINDED AUTOMATICALLY" IS SAID ONLY WHERE THE SERVER WRITES (lead a): the list read the contract's main
           address, while the morning run writes to the person chosen on the duty (o.remindTo, srvChaseTo) — so a duty
           whose chosen person was gone read "reminded", and one whose chosen person had the only address read "nobody
           to remind". One reading now, the server's (obTheirRemindTo). */
test('FE17-4 the Obligations list says who their reminder goes to as the server sends it', () => {
  const { buildWorld } = require('./world');
  const win = buildWorld({ intelView: true, contractView: true }).win;
  const isoIn = d => { const t = new Date(); t.setUTCHours(12, 0, 0, 0); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
  const mk = (id, over, ob) => Object.assign({ id, name: 'Agreement ' + id, counterparty: 'Nordkust', status: 'Signed', folder: 'proc', fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [], obligations: [Object.assign({ id: 't1', desc: 'Deliver the accounts', due: isoIn(20), status: 'open', party: 'theirs', remindTheirs: true }, ob)] }, over);
  /* only the chosen person has an address */
  const A = mk('MK-A', { participants: [{ id: 'p1', role: 'negotiate', name: 'Grace Njeri', email: 'grace@nordkust.example' }] }, { remindTo: 'p1' });
  /* the chosen person is gone; the contract's own address is still on file */
  const B = mk('MK-B', { counterpartyEmail: 'ops@nordkust.example', participants: [] }, { remindTo: 'p-gone' });
  /* on hold: the run writes to nobody */
  const C = mk('MK-C', { counterpartyEmail: 'ops@nordkust.example', hold: { at: new Date().toISOString() } }, {});
  win.state = Object.assign(win.state || {}, { contracts: [A, B, C], view: 'obligations', settings: Object.assign((win.state && win.state.settings) || {}, { remindTheirs: { on: true } }) });
  win.getContract = id => [A, B, C].find(c => c.id === id) || null;
  const auto = win.i18t('obt_rem_theirs_auto');
  assert.equal(win.obnRemWord(A.obligations[0], A), auto, 'the chosen person is written to');
  assert.equal(win.obnNobody(A.obligations[0], A), false, 'there is somebody to remind');
  assert.notEqual(win.obnRemWord(B.obligations[0], B), auto, 'the run writes to nobody when the chosen person is gone');
  assert.notEqual(win.obnRemWord(C.obligations[0], C), auto, 'a deal on hold reminds nobody');
  const plain = s => String(s).replace(/<[^>]+>/g, '');
  assert.doesNotMatch(plain(win.obligationReminderSay(B.obligations[0], B)), /Nordkust is reminded by email/);
});

/* FE17-5  JAMBO'S /chase-all OFFERS ONLY WHAT MAY BE CHASED: a duty on a declined or on-hold deal was listed (late, so
           ticked) and every press refused by the chase route (srvChaseShutWhy). It asks obChaseShutKey, the page's twin. */
test('FE17-5 Chase everyone lists nothing on a declined, archived or on-hold deal', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const CA = fs.readFileSync(path.join(__dirname, '..', 'js/copilotacts.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const OB = fs.readFileSync(path.join(__dirname, '..', 'js/obligations.js'), 'utf8');
  const shutSrc = OB.slice(OB.indexOf('function obChaseShutKey'), OB.indexOf('\n}\n', OB.indexOf('function obChaseShutKey')) + 3);
  const day = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const duty = { id: 'o1', desc: 'Insurance certificate', due: day(-9), party: 'theirs', status: 'open' };
  const book = [
    { id: 'OK', counterparty: 'Open Co', obligations: [{ ...duty }] },
    { id: 'DEC', counterparty: 'Declined Co', status: 'Declined', obligations: [{ ...duty }] },
    { id: 'HOLD', counterparty: 'Held Co', hold: { at: new Date().toISOString() }, obligations: [{ ...duty }], move: { k: 'them' } },
  ];
  const win = { negWhoseMove: c => c.move || { k: 'clear' }, approvalState: () => ({ required: false }), obligationIsTheirs: o => o.party === 'theirs', obligationBlocked: () => false,
    daysUntil: d => Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z')) / 864e5), dateOnly: d => d };
  vm.runInNewContext(shutSrc + '\nwindow.obChaseShutKey = obChaseShutKey;', { window: win });
  const ctx = { window: win, state: { contracts: book }, contractRef: c => c.id, canEdit: () => true, currentUser: () => ({ id: 'u1', name: 'Young M', role: 'admin' }),
    _caT: k => k, _caE: s => String(s), Date, isFinite, Math, String, Number };
  vm.createContext(ctx);
  const at = n => { const i = CA.indexOf(n); assert.ok(i >= 0, n); return i; };
  const grab = n => CA.slice(at(n), CA.indexOf('\n}\n', at(n)) + 3);
  const line = n => CA.slice(at(n), CA.indexOf('\n', at(n)) + 1);
  vm.runInContext(['const CA_CHASE_DAYS', 'const CA_CHASE_LATE', 'const _caCmdBook'].map(line).join('')
    + ['function caCmdDaySaid', 'function caCmdChaseRows', 'function caCmdChaseAll'].map(grab).join('\n') + '\nObject.assign(this, { caCmdChaseAll });', ctx);
  const ids = Array.from(ctx.caCmdChaseAll()).map(r => r.c.id + ':' + r.kind);
  assert.deepEqual(ids, ['OK:duty'], 'only the open deal is offered: ' + JSON.stringify(ids));
});
