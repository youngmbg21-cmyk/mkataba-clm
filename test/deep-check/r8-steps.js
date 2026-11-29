/* DEEP CHECK ROUND 8 — shared steps for the round's proving tests (found 29 Nov 2026). */
const crypto = require('node:crypto');
const path = require('node:path');
const { world, make, mint, signOn, ours, grace, get, put, iso } = require('../f1293-deep-check-fe-r7-steps');
const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const WORDS = 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.';
const ourSig = () => ({ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: iso(), method: 'session-authenticated', form: 'typed', typedName: 'Unrestricted Legal' });
/* our signature on our step, as the page saves it — `extra` rides on the same save */
async function signOurs(W, id, extra = {}) {
  const [c, v] = await get(W.unrestricted, id);
  c.signatures = (c.signatures || []).concat([ourSig()]);
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, at: iso(), by: 'Unrestricted Legal' } : x);
  Object.assign(c, extra);
  return put(W.unrestricted, c, v);
}
/* their signature down a link bound to their step */
async function theySign(h, W, id) {
  const m = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, 'sign', { signerId: 'cp1' });
  if (m.status !== 200) throw new Error('mint: ' + m.text);
  const r = await signOn(h, m.json.token);
  if (r.status !== 200) throw new Error('sign: ' + r.text);
  return m.json.token;
}
const outbox = h => { const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(path.join(h.dataDir, 'hati.db'));
  try { return d.prepare('SELECT to_addr, subject, body FROM outbox').all(); } finally { d.close(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = { world, make, mint, signOn, ours, grace, get, put, iso, sha, WORDS, ourSig, signOurs, theySign, outbox, wait };
