/* DEEP CHECK ROUND 5 — shared steps for the round's proving tests (found 29 Nov 2026, not yet fixed). */
const { startHati, seedWorkspace, nameASigner } = require('../helpers');
async function get(cl, id) { const f = await cl.json('/api/contracts/' + id); const v = f._v; delete f._v; return [f, v]; }
const put = (cl, c, v) => cl.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: v } });
const iso = () => new Date().toISOString();
module.exports = { startHati, seedWorkspace, nameASigner, get, put, iso };
