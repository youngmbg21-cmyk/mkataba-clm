'use strict';
/* DEEP CHECK ROUND 16 — FRESH EYES (separate reviewer, 30 Nov 2026). Run: node --test test/f1315-deep-check-fe-r16-server.test.js
   Playbook, standards and risks: what the SERVER must hold even when the page is skipped. Each test was red on main.
   (a) A standard changes only by a proposal WITH A REASON — the page asks it, the route did not (FE16-1).
   (b) ONE STANDARD PER TOPIC — a change to one standard may not move it onto a topic another standard holds (FE16-2).
   (c) An ESCALATED departure is ACCEPTED only by who may decide it (an admin, a named decider, the colleague asked) —
       the route guarded the refusal only (FE16-3).
   (d) A new check that CARRIES a colleague's acceptance keeps THEIR name, and the server itself says when the wording
       moved under it (staleQuote) — it re-stamped the carried acceptance with whoever ran the check, and a carry
       without the flag stood on moved words (FE16-4).
   (e) A "no" on a departure always carries its reason (FE16-5). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1292-deep-check-r6-steps');

const LIB = [
  { id: 'cl-liab', category: 'Liability cap', name: 'Liability cap at 12 months fees', preferred: 'Capped at 12 months of fees.', guidance: '' },
  { id: 'cl-law', category: 'Governing law', name: 'Kenyan law', preferred: 'Kenyan law and courts.', guidance: '' },
];
const PB = { _default: { label: 'All contracts', positions: [{ category: 'Governing law', pos: 'required', clause: 'cl-law', escalate: true },
  { category: 'Liability cap', pos: 'required', clause: 'cl-liab', escalate: true }], ranges: [] } };

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { if (h) await h.stop(); });

describe('fe-r16 the standards route', () => {
  test('(a) a proposal with no reason is refused', async () => {
    const r = await W.admin.raw('/api/standards/changes', { method: 'POST', body: { clauseId: 'cl-liab', baseLibrary: LIB, basePlaybook: PB,
      draft: { name: 'Liability cap', category: 'Liability cap', ask: 'Capped at the fees.', firm: 'push' }, why: '   ' } });
    assert.equal(r.status, 400, 'a change to a standard waits with its reason, or not at all: ' + r.text);
  });
  test('(b) a change may not move a standard onto a topic another standard holds', async () => {
    const r = await W.admin.raw('/api/standards/changes', { method: 'POST', body: { clauseId: 'cl-liab', baseLibrary: LIB, basePlaybook: PB,
      draft: { name: 'Liability cap', category: 'Governing law', ask: 'Capped at the fees.', firm: 'push' }, why: 'Rename' } });
    assert.equal(r.status, 409, 'two standards would answer for Governing law: ' + r.text);
  });
});

const QUOTE = 'Liability is unlimited.';
async function seedEscalated(over = {}) {
  const [c, v] = await get(W.admin, 'MK-A2');
  const nv = W.users.novalues;
  c.playbook = { key: 'supply', label: 'Supply', source: 'ai', at: '2026-11-29T09:00:00.000Z', verdicts: [
    { category: 'Limitation of liability', status: 'deviation', position: 'Liability capped at the contract value.', quote: QUOTE, escalate: true,
      escalation: { to: { id: String(nv.id), name: nv.name }, by: 'Amina Otieno', at: iso() }, ...over }] };
  const r = await put(W.admin, c, v);
  assert.equal(r.status, 200, r.text);
}

describe('fe-r16 a departure on the server', () => {
  test('(c) a member who may not decide it cannot accept an escalated departure', async () => {
    await seedEscalated();
    let [c, v] = await get(W.unrestricted, 'MK-A2');
    c.playbook.verdicts[0].accepted = { by: 'Unrestricted Legal', byId: String(W.users.unrestricted.id), role: 'admin', at: iso(), why: 'fine by me', quote: QUOTE };
    assert.equal((await put(W.unrestricted, c, v)).status, 200);
    [c] = await get(W.admin, 'MK-A2');
    assert.equal(c.playbook.verdicts[0].accepted, undefined, 'the acceptance of somebody not asked, not an admin and not a decider stood');
  });
  test('(c) the colleague it was escalated to may accept it, stamped as themself', async () => {
    await seedEscalated();
    let [c, v] = await get(W.novalues, 'MK-A2');
    c.playbook.verdicts[0].accepted = { by: 'x', byId: 'x', role: 'admin', at: iso(), why: 'agreed with legal', quote: QUOTE };
    assert.equal((await put(W.novalues, c, v)).status, 200);
    [c] = await get(W.admin, 'MK-A2');
    assert.equal(String(c.playbook.verdicts[0].accepted.byId), String(W.users.novalues.id));
    assert.equal(c.playbook.verdicts[0].accepted.role, 'legal', 'the role is the account\'s, never the page\'s claim');
  });
  test('(d) a new check carrying a colleague\'s acceptance keeps their name; the server marks moved words itself', async () => {
    const adminId = String((await W.admin.json('/api/bootstrap')).me.id);
    const given = { by: 'Amina Otieno', byId: adminId, role: 'admin', at: '2026-11-29T10:00:00.000Z', why: 'ok for now', quote: QUOTE };
    await seedEscalated({ accepted: given });
    let [c, v] = await get(W.unrestricted, 'MK-A2');
    const was = c.playbook.verdicts[0].accepted;
    assert.equal(String(was.byId), adminId, 'seeded as the admin\'s');
    /* the page's own new run (pbCarryDecisions): reworded, the acceptance carried and marked stale */
    c.playbook = { ...c.playbook, at: '2026-11-30T09:00:00.000Z', verdicts: [{ ...c.playbook.verdicts[0], quote: 'Liability is unlimited, save fraud.', accepted: { ...was, staleQuote: true } }] };
    assert.equal((await put(W.unrestricted, c, v)).status, 200);
    [c] = await get(W.admin, 'MK-A2');
    assert.equal(String(c.playbook.verdicts[0].accepted.byId), adminId, 'the acceptance now names whoever ran the check, not who gave it');
    assert.equal(c.playbook.verdicts[0].accepted.staleQuote, true);
    /* a carry that leaves the flag off on moved words does not settle it either */
    await seedEscalated({ accepted: given });
    [c, v] = await get(W.unrestricted, 'MK-A2');
    c.playbook = { ...c.playbook, at: '2026-11-30T11:00:00.000Z', verdicts: [{ ...c.playbook.verdicts[0], quote: 'Liability is unlimited, save wilful default.', accepted: { ...given } }] };
    assert.equal((await put(W.unrestricted, c, v)).status, 200);
    [c] = await get(W.admin, 'MK-A2');
    const a = c.playbook.verdicts[0].accepted;
    assert.ok(a && a.staleQuote === true, 'an acceptance of other words was carried onto the new words as settled: ' + JSON.stringify(a));
  });
  test('(e) a refusal with no reason is not kept', async () => {
    await seedEscalated();
    let [c, v] = await get(W.novalues, 'MK-A2');
    c.playbook.verdicts[0].refused = { by: 'x', byId: 'x', role: 'legal', at: iso(), why: '  ' };
    assert.equal((await put(W.novalues, c, v)).status, 200);
    [c] = await get(W.admin, 'MK-A2');
    assert.equal(c.playbook.verdicts[0].refused, undefined, 'a "no" with no reason was kept');
  });
});
