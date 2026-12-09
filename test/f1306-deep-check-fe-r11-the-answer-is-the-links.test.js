/* ============================================================
   f1306 — Deep Check round 11, fresh eyes: AN ANSWER FROM THEIR PAGE IS THE LINK'S, NOT THE PAGE'S
   ============================================================
   POST /api/shares/:token/respond stored the page's body as it came. Three of its fields decide where and when the
   answer lands, and all three were the page's word:
     · `id`    — our browser files the answer on getContract(response.id): a link to one contract could
                 decline, accept, or answer the changes of ANOTHER contract in the workspace;
     · `token` — which link (so which outside party) answered (respPartyId): one party could answer as another;
     · `at`    — the time on their signature, acceptance or decline: a signature could be dated by the signer's page.
   The server now stamps all three from the link row and its own clock, and the list our browser reads
   (GET /api/shares/pending) re-reads id and token off the link row, so an answer stored before this holds too. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

const mk = (id, name) => ({ id, name, counterparty: 'Brava Africa Ltd', folder: 'proc', value: 100000, valueType: 'standard',
  status: 'Under Review', format: 'text', redlineText: 'Article 1 Payment\n\nPayable within thirty (30) days.',
  fields: {}, metadata: {}, signatures: [], obligations: [], rounds: [], versions: [], changes: [] });

describe('f1306 — an answer from their page is the link\'s', () => {
  let h, W, tok;
  before(async () => {
    h = await startHati();
    W = await seedWorkspace(h);
    for (const c of [mk('MK-FE11A', 'Agreement A'), mk('MK-FE11B', 'Agreement B')])
      await W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    const r = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'negotiate', org: 'Highland Corporate Ltd', contract: mk('MK-FE11A', 'Agreement A') },
      recipient: { name: 'Moses Kurua', email: 'moses@example.co.ke' }, channel: 'link', purpose: 'negotiate' } });
    tok = r.token || (r.link || '').split('share=')[1];
    const a = await h.client('anon').raw(`/api/shares/${tok}/respond`, { method: 'POST', body: {
      kind: 'hati-response', action: 'decline', name: 'Moses Kurua', comment: 'No.',
      id: 'MK-FE11B', token: 'somebody-elses-link', at: '2020-01-01T00:00:00.000Z' } });
    assert.equal(a.status, 200, 'the answer itself is an ordinary one and is taken');
  });
  after(async () => { await h.stop(); });

  test('the answer names the contract its link is for, never the one the page named', async () => {
    const list = await W.admin.json('/api/shares/pending');
    const item = list.find(x => x.token === tok);
    assert.ok(item, 'the answer is listed for our side to file');
    assert.equal(item.response.id, 'MK-FE11A', 'our browser files the answer on response.id — it must be the link\'s contract');
  });
  test('the answer names its own link, never another link\'s token', async () => {
    const item = (await W.admin.json('/api/shares/pending')).find(x => x.token === tok);
    assert.equal(item.response.token, tok, 'respPartyId reads response.token — a page must not choose which party answered');
  });
  test('the time on the answer is the server\'s, never the page\'s', async () => {
    const item = (await W.admin.json('/api/shares/pending')).find(x => x.token === tok);
    assert.notEqual(item.response.at, '2020-01-01T00:00:00.000Z', 'a page must not date its own answer (or signature)');
    assert.ok(Date.now() - Date.parse(item.response.at) < 10 * 60 * 1000, 'dated when the server took it');
  });
  test('the browser files a polled answer with the link the server named', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'core.js'), 'utf8');
    const body = src.slice(src.indexOf('async function pollPendingResponses'), src.indexOf('const POLL_SLOW'));
    assert.match(body, /applyResponse\(c,\s*item\.response,\s*\{[^}]*token:\s*item\.token/, 'the poller hands applyResponse the listed token');
  });
});
