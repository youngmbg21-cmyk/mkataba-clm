/* DEEP CHECK ROUND 9, FRESH EYES ON THE FIXES (29 Nov 2026). Run: node --test test/f1298-deep-check-fe2-r9-signing-links-said-twice.test.js
   THE FIX (R9-1): POST /api/shares now writes ONE History line for EVERY send (the two-minute skip is gone) and returns
   it as `trailLine`, so the page adds those exact words and the append-only merge keeps one line a send.
   THE FAULT: two page doors still write a line of their own on top of the route's, so one send is said twice.
     · issueSigningRouteLinks (the signing route's "issue the links") mints one link per signer — each now leaves the
       route's line — and then logs its own "Signing links issued from the route — …" naming every one of them again.
     · reshareToLastRecipient, when it has to mint a NEW link beside a stranded copy, logs its own stranded sentence
       instead of the route's words: the route's line and the page's line for the same send. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });
const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
const fnBody = name => { const at = CORE.indexOf('function ' + name + '('); return CORE.slice(at, CORE.indexOf('\n}\n', at)).replace(/\/\*[\s\S]*?\*\//g, ''); };

test('FE2-R9 issuing the signing links says each link once', async () => {
  const id = 'MK-FE2SL1';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 }), S.peter({ order: 3 })]);
  for (const p of [S.grace(), S.peter()]) {
    const r = await W.unrestricted.raw('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', contract: { id, name: 'Milk supply ' + id } },
      recipient: { name: p.name, email: p.email }, channel: 'email', purpose: 'sign', durable: false, expiryDays: 30, signerId: p.id } });
    assert.equal(r.status, 200, r.text);
  }
  const lines = await S.sharedLines(W, id);
  assert.equal(lines.length, 2, 'the route said each signing link: ' + JSON.stringify(lines.map(l => l.detail)));
  const body = fnBody('issueSigningRouteLinks');
  assert.doesNotMatch(body, /logAudit\(c,'Shared',`Signing links issued from the route/,
    'the page then writes a third line naming both links again — every signing link is said twice in History');
});

test('FE2-R9 a new link minted beside a stranded copy is said once', () => {
  const body = fnBody('reshareToLastRecipient');
  /* the route's words are taken only when nothing is stranded; with a stranded copy the page writes its own line too */
  assert.doesNotMatch(body, /\(!reused && !stranded && r && r\.trailLine\) \? r\.trailLine\.detail\s*: detail\+stranded/,
    'with a stranded copy the page writes its own sentence beside the route\'s line: two History lines for one send');
});
