/* DEEP CHECK ROUND 14 — R14-7 (fresh eyes, 30 Nov 2026). Run: node --test test/f1311-deep-check-r14-7-a-withdrawn-ask-stays-withdrawn-after-a-signature.test.js
   THE PROMISE: nothing is changed or decided once anybody has signed (negoWordingFrozen at the funnel and negoResolve;
   the server's R12-2 wall refuses a change added, or one whose wording or decision moved, between two signatures).
   THE FAULT: putting a withdrawn ask back on the table is a decision on the negotiation that neither the browser
   (negoUnwithdraw asks no freeze) nor the server (srvChangesMovedSince reads only hash and status) refuses after a
   signature. A refused ask its asker had let go can be put back on the table over
   wording one party has already signed — the record then shows a live disagreement about signed words, and our own
   signature is refused over it (srvNegotiationOpen counts a refused ask nobody withdrew). Red on origin/main 92df870. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld, supplyContract } = require('./world');
const { startHati, seedWorkspace, get, put, signOurs, iso } = require('./f1292-deep-check-r6-steps');

const BODY = 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.';
const refused = (over = {}) => ({ id: 'CHG-001', clauseId: 'cl_2', changeType: 'modify', oldText: 'Payment within thirty days.',
  newText: 'Payment within ninety days.', status: 'rejected', authorSide: 'owner', author: 'Unrestricted Legal',
  hash: 'h1', createdAt: iso(), roundN: 1, revisions: [], withdrawn: { by: 'Unrestricted Legal', side: 'owner', at: iso() }, ...over });

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { if (h) await h.stop(); });

async function halfSigned(id, changes){
  const base = { id, name: 'Milk supply ' + id, counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review',
    value: 600000, valueType: 'standard', template: null, redlineText: BODY, format: 'text', fields: {},
    metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [], changes };
  const r0 = await put(W.unrestricted, base, 0);
  assert.equal(r0.status, 200, 'stored: ' + r0.text);
  const [c, v] = await get(W.unrestricted, id);
  const r1 = await put(W.unrestricted, signOurs(W, c), v);
  assert.equal(r1.status, 200, 'our signature goes on: ' + r1.text);
  return get(W.unrestricted, id);
}

test('R14-7 the server: a withdrawn ask is not put back on the table once one party has signed', async () => {
  const [c, v] = await halfSigned('MK-R147A', [refused()]);
  c.changes = c.changes.map(x => ({ ...x, withdrawn: null }));
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 409, 'a withdrawn ask was put back on signed wording: ' + r.status + ' ' + r.text);
});

test('R14-7 the server [control]: every other save between signatures still passes', async () => {
  const [c, v] = await halfSigned('MK-R147B', [refused()]);
  c.metadata = { ...(c.metadata || {}), note: 'filed in the blue folder' };
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 200, r.text);
});

function page(){
  const w = buildWorld({ negotiationView: true, contractView: true });
  const { win } = w;
  const toasts = [];
  win.toast = (m, k) => { toasts.push(String(k) + ':' + String(m)); };
  const c = supplyContract({ redlineText: '<h2>1. Services</h2><p>AWL shall provide services.</p><h2>2. Payment</h2><p>Payment within thirty days.</p>' });
  win.negoInit(c);
  return { win, c, toasts };
}

test('R14-7 the page: Put it back is refused once anybody has signed, with the reason', () => {
  const { win, c, toasts } = page();
  c.changes.push(refused({ id: 'CHG-901' }));
  c.signatures = [{ party: 'counterparty', name: 'Amina Wanjiru', at: iso() }];
  assert.equal(win.negoUnwithdraw(c, 'CHG-901', { side: 'owner', by: 'You' }), null, 'put back is refused');
  assert.ok(c.changes.find(x => x.id === 'CHG-901').withdrawn, 'and the ask stays withdrawn');
  assert.ok(toasts.some(t => /^err:/.test(t)), 'the reason is said: ' + JSON.stringify(toasts));
});

/* A WITHDRAWAL STAYS OPEN between signatures (Deep Check R12 fresh eyes: "a signature, an acceptance, a decline and a
   withdrawal are not changes to the wording and stay open" on their link) — letting a refused ask go settles it. */
test('R14-7 [control] letting a refused ask go is still taken after a signature, page and server', async () => {
  const { win, c } = page();
  c.changes.push(refused({ id: 'CHG-902', withdrawn: null }));
  c.signatures = [{ party: 'counterparty', name: 'Amina Wanjiru', at: iso() }];
  assert.ok(win.negoWithdraw(c, 'CHG-902', { side: 'owner', by: 'You' }));
  const [s, v] = await halfSigned('MK-R147C', [refused()]);
  s.changes = s.changes.map(x => ({ ...x, withdrawn: { by: 'Someone else', side: 'owner', at: iso() } }));
  const r = await put(W.unrestricted, s, v);
  assert.equal(r.status, 200, 'a withdrawal re-stamped is not a put-back: ' + r.text);
});

test('R14-7 the page [control]: before any signature both still work', () => {
  const { win, c } = page();
  c.changes.push(refused({ id: 'CHG-903' }), refused({ id: 'CHG-904', withdrawn: null }));
  assert.ok(win.negoUnwithdraw(c, 'CHG-903', { side: 'owner', by: 'You' }));
  assert.ok(win.negoWithdraw(c, 'CHG-904', { side: 'owner', by: 'You' }));
});
