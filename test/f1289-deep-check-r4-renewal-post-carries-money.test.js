/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-renewal-post-carries-money.test.js
   THE PROMISE (f219): a colleague reads the renewal recommendation "but not the money inside it, if money is not
   theirs to see" — the GET that carries `_renewalAdvice` blanks signals.valueInWorkspaceCurrency/valueAsWritten.
   THE FAULTS: (a) POST /api/ai/renewal answers the person who pressed it — fresh or cached — with those two
   signals whole; (b) the model is handed the figure in SIGNALS for everyone and told to rest each reason on a
   fact, and its prose (headline, because, pushOn) is never masked, so a reason that restates the amount reaches
   the no-money reader through the GET too. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

const FIG = /78[,.   ]?000[,.   ]?000/;
const ADVICE = { verdict: 'renegotiate', headline: 'Renew, but push on price.', because: ['At KES 78,000,000 this is your largest retail deal.'], pushOn: [], watchIf: '' };
const tu = input => [{ type: 'tool_use', id: 'tu_rn', name: 'renewal_advice', input }];
let ai, h, W;
before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
after(async () => { await h.stop(); await ai.stop(); });

test('a · the advice they just asked for comes back without the money signals', async () => {
  ai.script(tu(ADVICE));
  const r = await W.novalues.json('/api/ai/renewal', { method: 'POST', body: { id: 'MK-B2' } });
  assert.ok(r.advice, 'control: advice written ' + JSON.stringify(r).slice(0, 200));
  assert.equal(r.advice.signals.valueAsWritten, undefined, 'valueAsWritten reached them: ' + JSON.stringify(r.advice.signals.valueAsWritten));
  assert.equal(r.advice.signals.valueInWorkspaceCurrency, undefined);
});
test('a · …and from the cache', async () => {
  const r = await W.novalues.json('/api/ai/renewal', { method: 'POST', body: { id: 'MK-B2' } });
  assert.equal(r.cached, true, 'control');
  assert.equal(r.advice.signals.valueAsWritten, undefined);
});
test('b · a reason that restates the amount never reaches the reader without money (the GET\'s carriage)', async () => {
  const g = await W.novalues.raw('/api/contracts/MK-B2');
  assert.ok(g.json._renewalAdvice, 'control: the advice rides the record');
  assert.ok(!FIG.test(JSON.stringify(g.json._renewalAdvice)), 'the advice\'s prose carried the figure: ' + JSON.stringify(g.json._renewalAdvice.data.because));
});
