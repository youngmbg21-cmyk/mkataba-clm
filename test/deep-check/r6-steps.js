/* DEEP CHECK ROUND 6 — shared steps for the round's proving tests (found 29 Nov 2026). */
const { startHati, seedWorkspace, nameASigner } = require('../helpers');
async function get(cl, id) { const f = await cl.json('/api/contracts/' + id); const v = f._v; delete f._v; return [f, v]; }
const put = (cl, c, v) => cl.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: v } });
const iso = () => new Date().toISOString();
/* the server's own srvApprovalStamp, copied so a test can write the approver's yes as the page writes it */
const apHash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(16); };
function apStamp(c) {
  const f = (c && c.fields) || {}, fields = {};
  Object.keys(f).sort().forEach(k => { const v = f[k]; if (v != null && String(v).trim() !== '') fields[k] = String(v); });
  return { v: 2, value: Number((c && c.value) || 0),
    doc: apHash(String((c && c.redlineText) || '') + '\u0000' + String((c && c.upload && c.upload.fileHash) || '')),
    fields, parties: apHash([c && c.party, c && c.counterparty].map(x => String(x || '').trim().toLowerCase()).join('|')),
    legacy: apHash(String((c && c.redlineText) || '') + '\u0000' + JSON.stringify((c && c.fields) || {})
      + '\u0000' + String((c && c.upload && c.upload.fileHash) || '')) };
}
const mySig = (name, email) => ({ party: 'internal', name, email, at: iso(), method: 'session-authenticated', form: 'typed' });
module.exports = { startHati, seedWorkspace, nameASigner, get, put, iso, apStamp, mySig };
/* BOTH SIDES NAMED (R6-3's rule since the fix): our row first, theirs after — a signature of ours ticks our row */
const bothSides = (W, over = {}) => [
  { id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false, ...over },
  { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }];
/* our signature AND our row ticked, on a route naming both sides */
function signOurs(W, c) {
  if (!(c.signerPlan || []).some(x => x && x.party === 'counterparty')) c.signerPlan = bothSides(W);
  c.signatures = (c.signatures || []).concat([mySig('Unrestricted Legal', 'everything@example.co.ke')]);
  c.signerPlan = c.signerPlan.map(x => x && x.memberId === W.users.unrestricted.id ? { ...x, signed: true, at: iso() } : x);
  return c;
}
module.exports.bothSides = bothSides; module.exports.signOurs = signOurs;
