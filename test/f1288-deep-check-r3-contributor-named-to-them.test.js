/* DEEP CHECK ROUND 3 — R3-5 (found 29 Nov 2026; red on today's code; ASKS THE OWNER).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-contributor-named-to-them.test.js
   THE DESK'S CONTRIBUTOR IS NAMED TO THE OTHER SIDE. The desk's promise (buildSharePayload,
   js/core.js): "THE CONTRIBUTORS ARE STILL INTERNAL. One name travels because a deal has a
   contact; the roster does not, and neither does the fact that a desk exists." — so the copy's
   contact is the LEAD. But each change carries its author's name (`author`), and a suggestion
   a contributor wrote and the lead adopted keeps the CONTRIBUTOR's name; their page prints it
   under our ask ("Grace Mwangi · 12 Nov", js/views/portal.js pol-nt-q). The other side learns a
   second negotiator works the deal behind the lead. (The wall test records "colleagues' names
   DO travel with a change, by design" — hence the owner's ruling is asked.) */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadViews, STUB_TEMPLATES, STUB_FOLDERS } = require('./dom');

const LEAD = 'Wanjiru Kamau', CONTRIBUTOR = 'Grace Mwangi';
test('an adopted suggestion travels without its contributor\'s name; the lead is the one name', () => {
  const s = loadViews(['js/richdoc.js', 'js/redline.js', 'js/clausemodel.js', 'js/negotiation.js', 'js/review.js', 'js/core.js'], { TEMPLATES: STUB_TEMPLATES, FOLDERS: STUB_FOLDERS });
  const c = { id: 'MK-D1', name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH', status: 'Under Review',
    folder: 'dist', fields: {}, metadata: {}, rounds: [], versions: [], signatures: [], value: 1, format: 'rich',
    redlineText: '<h2>4. Payment</h2><p>Thirty days.</p>',
    desk: { leadId: 'u_w', lead: { id: 'u_w', name: LEAD }, roster: [{ id: 'u_g', name: CONTRIBUTOR, seat: 'contributor' }] },
    changes: [{ id: 'CHG-1', clauseId: 'c4', clauseLabel: '4. Payment', type: 'edit', changeType: 'modify', status: 'pending',
      authorSide: 'owner', author: CONTRIBUTOR, authorId: 'u_g', summary: 'forty-five days', createdAt: '2026-11-12T09:00:00.000Z',
      suggested: { by: CONTRIBUTOR, byId: 'u_g', at: '2026-11-12T09:00:00.000Z', adoptedAt: '2026-11-12T10:00:00.000Z', adoptedBy: LEAD } }] };
  const p = s.buildSharePayload(c, 'hash', { org: 'Wanjiru Catering Ltd', sharedBy: LEAD }, { purpose: 'negotiate' });
  assert.equal(p.sharedBy, LEAD, 'the contact is the lead');
  assert.ok(((p.contract && p.contract.changes) || []).length === 1, 'the adopted ask travels');
  assert.ok(!JSON.stringify(p).includes(CONTRIBUTOR), 'the contributor\'s name travels on the adopted ask (their page prints it)');
});
/* AND THE SERVER, WHATEVER THE COPY SAYS: the stored change's adopted stamp decides the name that is served */
const { startHati, seedWorkspace, FIXTURES } = require('./helpers');
test('the server serves an adopted suggestion in the adopter\'s name even from a copy naming the contributor', async () => {
  const contracts = FIXTURES.map(c => c.id !== 'MK-A2' ? c : { ...c, changes: [{ id: 'CHG-1', clauseId: 'c4', status: 'pending', authorSide: 'owner',
    author: CONTRIBUTOR, createdAt: '2026-11-12T09:00:00.000Z', suggested: { by: CONTRIBUTOR, byId: 'u_g', at: '2026-11-12T09:00:00.000Z', adoptedAt: '2026-11-12T10:00:00.000Z', adoptedBy: LEAD } }],
    negotiation: { round: 1, turnAt: '2026-11-13T09:00:00.000Z' } });
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { contracts, approvalRules: [] });
    const r = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
      org: 'Highland Corporate Ltd', sharedBy: LEAD, at: new Date().toISOString(),
      contract: { id: 'MK-A2', name: 'Raw Milk Collection', redlineText: 'Words.', format: 'text',
        changes: [{ id: 'CHG-1', clauseId: 'c4', status: 'pending', authorSide: 'owner', author: CONTRIBUTOR }] } },
      recipient: { name: 'Ola', email: 'ola@nandi.co.ke' }, channel: 'link', purpose: 'negotiate', expiryDays: 14 } });
    assert.ok(r && r.token, JSON.stringify(r).slice(0, 200));
    const got = await h.client('them').raw('/api/shares/' + r.token);
    assert.ok(got.text.includes(LEAD), 'the adopter is named');
    assert.ok(!got.text.includes(CONTRIBUTOR), 'the contributor\'s name is served to the other side');
  } finally { await h.stop(); }
});
