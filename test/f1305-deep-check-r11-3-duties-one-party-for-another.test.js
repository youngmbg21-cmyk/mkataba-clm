/* DEEP CHECK ROUND 11 — R11-3 (found 30 Nov 2026). Run: node --test test/f1305-deep-check-r11-3-duties-one-party-for-another.test.js
   THE PROMISE (Who does what, owner 22 Nov 2026): each side answers for ITSELF, as a company — "the link's, never
   the body's"; a party's move is that party's; nobody answers for somebody else.
   THE FAULT: on a contract with two outside parties, both links write the one "theirs" answer. Juno says "not how we
   read it"; Nordfrakt's page shows that as its own answer ("You said not how we read it", with Undo), and Nordfrakt's
   Agree or Undo wipes Juno's answer — the line then reads "Both agree" though Juno never agreed. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const PARTIES = [
  { id: 'py_us', name: 'Highland Corporate Ltd', side: 'ours' },
  { id: 'py_a', name: 'Juno Limited', side: 'theirs', involvement: 'negotiate' },
  { id: 'py_b', name: 'Nordfrakt AB', side: 'theirs', involvement: 'negotiate' },
];
const triage = { steps: { oblig: { ok: true, found: [{ desc: 'Each carrier insures the goods it carries', quote: 'Each carrier insures the goods.', clause: '4', party: 'them' }] } } };
let h, W, juno, nord, key;
const mint = async (partyId, name) => {
  const r = await W.admin.json('/api/shares', { method: 'POST', body: { partyId, purpose: 'negotiate', channel: 'link', durable: true,
    recipient: { name }, payload: { kind: 'hati-share', org: 'Highland', purpose: 'negotiate', contract: { id: 'MK-R113', name: 'Haul' } } } });
  assert.ok(r.token, JSON.stringify(r)); return r.token;
};
const open = async tok => (await (await fetch(h.base + '/api/shares/' + tok)).json()).duties;
const answer = (tok, a) => fetch(h.base + '/api/shares/' + tok + '/duties', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base },
  body: JSON.stringify({ key, answer: a }) }).then(async r => ({ status: r.status, text: await r.text() }));
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [], contracts: [{ id: 'MK-R113', name: 'Haul', counterparty: 'Juno Limited', folder: 'proc',
    value: 1, valueType: 'standard', status: 'Under Review', template: 'RM', fields: {}, metadata: {}, comments: [], audit: [],
    signatures: [], obligations: [], rounds: [], changes: [], parties: PARTIES, triage }] });
  juno = await mint('py_a', 'Jun Ito'); nord = await mint('py_b', 'Lars Berg');
  const d = await open(juno); assert.ok(d && d.rows && d.rows.length === 1, JSON.stringify(d)); key = d.rows[0].key;
  const r = await answer(juno, 'no'); assert.equal(r.status, 200, r.text);
});
after(async () => { if (h) await h.stop(); });

test('R11-3 Juno\'s answer is not shown to Nordfrakt as Nordfrakt\'s own', async () => {
  const d = await open(nord);
  assert.equal(d.rows[0].theirs, null, 'Nordfrakt\'s page draws Juno\'s answer as its own: ' + JSON.stringify(d.rows[0]));
});
test('R11-3 Nordfrakt\'s Agree does not wipe Juno\'s "not how we read it"', async () => {
  const r = await answer(nord, 'yes'); assert.equal(r.status, 200, r.text);
  const d = await open(juno);
  assert.ok(d.rows[0].theirs && d.rows[0].theirs.answer === 'no', 'Juno\'s answer was replaced by Nordfrakt\'s: ' + JSON.stringify(d.rows[0]));
  assert.notEqual(d.rows[0].state, 'agreed', 'the line reads agreed though Juno said not how they read it');
});
