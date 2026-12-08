/* DEEP CHECK ROUND 9 — The Send screen: shared steps for the round's proving tests (found 29 Nov 2026). */
const path = require('node:path');
const { shareKey } = require('./helpers');
const { startHatiWithMail, seedWorkspace } = require('./helpers');
const { make, mint, ours, grace, peter, get, put, iso } = require('./f1293-deep-check-fe-r7-steps');
/* a workspace whose mail goes to a stand-in provider (h.mail.sent is what really left) */
async function worldMail(opts) { const h = await startHatiWithMail(opts); const W = await seedWorkspace(h, { approvalRules: [] }); return { h, W }; }
const db = h => { const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(path.join(h.dataDir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
function sql(h, q, ...args) { const d = db(h); try { const st = d.prepare(q); return /^\s*select/i.test(q) ? st.all(...args) : st.run(...args); } finally { d.close(); } }
const shareRow = (h, token) => sql(h, 'SELECT * FROM shares WHERE token=?', shareKey(token))[0];
const trail = async (W, id) => { const [c] = await get(W.admin, id); return (c.audit || []); };
const sharedLines = async (W, id) => (await trail(W, id)).filter(a => a && a.action === 'Shared');
/* a negotiation send the way the phone's sheet sends it (the route alone, no page line after it) */
const sendTo = (W, id, recipient, over = {}) => W.unrestricted.raw('/api/shares', { method: 'POST', body: {
  payload: { kind: 'hati-share', purpose: over.purpose || 'negotiate', purposeChosen: over.purpose || 'negotiate', contract: { id, name: 'Milk supply ' + id } },
  recipient, channel: over.channel || 'email', purpose: over.purpose || 'negotiate', durable: over.durable !== false, ...over.extra } });
module.exports = { worldMail, sql, shareRow, trail, sharedLines, sendTo, make, mint, ours, grace, peter, get, put, iso, seedWorkspace };
