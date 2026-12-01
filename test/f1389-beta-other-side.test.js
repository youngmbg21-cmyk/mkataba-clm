/* ============================================================
   f1389 — the other side can answer (beta test, 1 Dec 2026)
   ============================================================
   Claude played "Erik", the other side on our link, and gave up twice: Edit always opened clause 1, a highlight in
   the liability clause did nothing, Send back looked ready and did nothing, his first note went to his own team, and
   the Notes count stayed at 0. The other side has no Jambo, so every fix is on the page itself. Pinned here off the
   real counterparty page as the payload builds it. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { buildPortal, sharePayloadFor } = require('./portalworld');

const BODY = ['1. Definitions', 'Words have their ordinary meaning.', '', '2. Payment', 'Payable within thirty (30) days.', '',
  '3. Liability', 'Liability is capped at twelve months of fees.'].join('\n');
const CHANGE = {
  id: 'CHG-001', clauseId: 'c2', clauseLabel: '2. Payment', changeType: 'modify', type: 'modify', status: 'pending',
  oldText: 'Payable within thirty (30) days.', newText: 'Payable within forty-five (45) days.',
  ops: [{ op: 'del', text: 'thirty (30)' }, { op: 'ins', text: 'forty-five (45)' }],
  summary: 'Payment in 45 days', authorSide: 'owner', author: 'Amina Otieno',
};
function contract(over = {}){
  return { id: 'MK-BT1', name: 'Milk Supply Agreement', counterparty: 'Nandi Dairy', template: 'RM', status: 'Under Review',
    folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    format: 'text', redlineText: BODY, changes: [CHANGE], ...over };
}
function theirPage(over = {}){
  const p = buildPortal();
  const payload = sharePayloadFor(p, contract(over));
  payload.purpose = 'negotiate'; payload.purposeChosen = 'negotiate';
  p.win.renderSharePortal(payload, { token: 't', share: { recipientName: 'Erik Kiprop' } });
  const d = p.win.document;
  return { p, win: p.win, d, payload, $: s => d.querySelector(s), $$: s => [...d.querySelectorAll(s)] };
}
const foot = v => { const box = v.d.createElement('div'); box.innerHTML = v.win.portalOutFootHtml(contract(), v.payload); return box; };

describe('f1389 — the other side can answer', () => {
  test('E1: Edit opens the clause the reader is on, not clause 1', () => {
    const v = theirPage();
    const secs = v.$$('#pt-nego #rl-doc [data-clause]:not([data-clause="front"])').map(s => s.getAttribute('data-clause'));
    assert.ok(secs.length >= 3, 'the paper has its clauses: ' + secs.join(','));
    const last = secs[secs.length - 1];
    let opened = null;
    v.$('#pt-nego')._rlOpenEditor = id => { opened = id; return true; };
    v.win.portalReaderClauseSet(last);
    v.win.portalOpenEditor();
    assert.equal(opened, last, 'the liability clause, as pointed at');
    /* a press on the paper makes it the reader's clause too */
    const sec = v.$(`#pt-nego #rl-doc [data-clause="${secs[1]}"]`);
    sec.dispatchEvent(new v.win.Event('pointerdown', { bubbles: true }));
    v.win.portalOpenEditor();
    assert.equal(opened, secs[1], 'the clause pressed');
    /* a clause no longer drawn is never used */
    v.win.portalReaderClauseSet('gone-clause');
    v.win.portalOpenEditor();
    assert.notEqual(opened, 'gone-clause');
  });
  test('E4: with something still to answer, Send back says what first and its press is heard', () => {
    const v = theirPage();
    const box = foot(v);
    const send = box.querySelector('#pol-send');
    assert.ok(send, 'Send back is drawn');
    assert.equal(send.getAttribute('aria-disabled'), 'true', 'it waits, and says so to a screen reader');
    assert.ok(!send.hasAttribute('disabled'), 'but it is not a dead button: a press is heard');
    assert.match(send.getAttribute('title') || '', /Payment/, 'its reason names the clause owed');
    const say = box.querySelector('.pol-ft-say');
    assert.ok(say.classList.contains('is-why'));
    assert.match(say.textContent, /Accept, Reject or Counter/);
    assert.match(v.win.portalOutSendWhy({ changes: [] }, 'Highland'), /Nothing to send yet/, 'nothing owed: said too');
  });
  test('E9: Ask {org} a question stands beside Send back', () => {
    const v = theirPage();
    const ask = foot(v).querySelector('#pol-ask');
    assert.ok(ask, 'the button is drawn');
    assert.match(ask.textContent, /^Ask .+ a question$/);
  });
  test('E6: their notes start in the room we read; their team room is their own choice', () => {
    const v = theirPage();
    const c = contract();
    const rooms = v.win.negoNoteRoomList(c, { theirTeam: true }, 'counterparty');
    const ext = rooms.find(r => r.external);
    assert.ok(ext, 'there is a room shared with us');
    assert.equal(v.win.rlNpRoomNow(c, { theirTeam: true }, 'counterparty'), ext.key, 'they land in it');
    const mine = rooms.find(r => !r.external);
    if (mine){ v.win.rlNpSetRoom(mine.key); assert.equal(v.win.rlNpRoomNow(c, { theirTeam: true }, 'counterparty'), mine.key, 'a choice is kept'); }
  });
  test('E5: a first visit lands on the contract; the summary button says what it does', () => {
    const v = theirPage();
    assert.equal(v.$('#pw-page').dataset.ptTab, 'redlines');
    assert.equal(v.win.i18t('pol_open_redlines'), 'Read the contract and answer');
  });
});

describe('f1389 — the empty column says the way in they really have', () => {
  test('no pencil on their paper, so no sentence sends them to one', () => {
    const p = buildPortal();
    const payload = sharePayloadFor(p, contract({ changes: [] }));
    payload.purpose = 'negotiate'; payload.purposeChosen = 'negotiate';
    p.win.renderSharePortal(payload, { token: 't', share: { recipientName: 'Erik Kiprop' } });
    const txt = (p.win.document.querySelector('#pt-nego .rl-cards-empty') || {}).textContent || '';
    assert.ok(txt, 'the empty column is drawn');
    assert.doesNotMatch(txt, /button on any clause/, 'no pencil that is never drawn');
    assert.match(txt, /Propose a change/);
  });
});
