/* ============================================================
   NOTHING LEAVES BEFORE JAMBO HAS READ IT — THE BROWSER'S HALF (owner, 2 Dec 2026: "Block every way of sending or sharing
   until Jambo has read the contract"; picks: "Send anyway, with a reason" when Jambo cannot read; "Only what changed")
   ============================================================
   The server stamps each read on the version it was and refuses every sending door without one (srvReadGate). This file
   asks the same question before a door opens, so a person is told at the press — with Read now beside it — never after a
   form was filled. ONE reading (readGateState, GET /api/contracts/:id/read-state, kept a minute and dropped on a save),
   ONE ask before a door (readGateAsk), ONE re-read of only what changed (readGateRead). It writes no contract.
   ============================================================ */
const READ_GATE_KEEP_MS = 60 * 1000;
const _rgState = new Map();   // cid → { at, st }
const readGateOn = () => !!(typeof state !== 'undefined' && state && state.readGate);
function readGateForget(cid){ if (cid == null) _rgState.clear(); else _rgState.delete(String(cid)); }
async function readGateState(c, o){
  if (!c || !readGateOn() || !(typeof API_MODE === 'function' && API_MODE())) return { state: 'ok', gate: false };
  const k = String(c.id), had = _rgState.get(k);
  if (had && !(o && o.fresh) && Date.now() - had.at < READ_GATE_KEEP_MS) return had.st;
  if (typeof flushSaves === 'function') try { await flushSaves(); } catch (_){ /* the state is asked anyway */ }
  let st = null;
  try { st = await api('contracts/' + encodeURIComponent(k) + '/read-state', 'GET', null, { quiet: true }); } catch (_){ st = null; }
  if (!st) return { state: 'ok', gate: false };   // the server's own refusal stands behind every door
  _rgState.set(k, { at: Date.now(), st });
  return st;
}
const readGateOk = st => !st || !st.gate || st.state === 'ok' || st.state === 'read' || st.state === 'skipped';
/* the sentence a held door says */
const readGateSay = st => i18t(st && st.state === 'stale' ? 'srv_rg_stale' : 'srv_rg_first');
/* THE ONE ASK BEFORE A DOOR: true where it may open; otherwise the sheet that says why, with Read now (and, where Jambo
   cannot read, Send anyway… with a reason), and false */
async function readGateAsk(c){
  const st = await readGateState(c, { fresh: true });
  if (readGateOk(st)) return true;
  readGateSheet(c, st);
  return false;
}
function readGateSheet(c, st){
  if (typeof lgpOpen !== 'function'){ if (typeof toast === 'function') toast(readGateSay(st), 'warn'); return; }
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  lgpOpen({ id: 'rg-sheet', title: readGateSay(st), sub: st && st.canSkip ? i18t('rg_skip_s') : '',
    html: st && st.canSkip ? `<label class="lgp-row"><span class="lgp-l">${E(i18t('rg_skip_l'))}</span><textarea id="rg-why" rows="2" maxlength="500" placeholder="${E(i18t('rg_skip_ph'))}"></textarea></label>` : '',
    primary: { label: i18t('rg_read_now'), attr: 'id="rg-read"' },
    ...(st && st.canSkip ? { alt: { label: i18t('rg_skip_go'), attr: 'id="rg-skip"' } } : {}), cancelAttr: 'data-dlg-cancel' });
  document.getElementById('rg-read')?.addEventListener('click', async ev => {
    const b = ev.currentTarget; b.disabled = true; if (typeof busySet === 'function') busySet(b, i18t('rg_reading'));
    const ok = await readGateRead(c);
    if (ok){ if (typeof closeModal === 'function') closeModal(); toast(i18t('rg_read_done'), 'ok'); }
    else { b.disabled = false; b.textContent = i18t('rg_read_now'); }
  });
  document.getElementById('rg-skip')?.addEventListener('click', async ev => {
    const why = String((document.getElementById('rg-why') || {}).value || '').trim();
    if (!why){ toast(i18t('srv_rg_why'), 'warn'); return; }
    ev.currentTarget.disabled = true;
    try { await api('contracts/' + encodeURIComponent(c.id) + '/read-skip', 'POST', { reason: why }); readGateForget(c.id);
      if (typeof closeModal === 'function') closeModal(); toast(i18t('rg_skip_done'), 'ok'); }
    catch (e){ ev.currentTarget.disabled = false; toast((e && e.message) || i18t('rg_failed', { why: '' }), 'err'); }
  });
}
/* READ NOW: a contract never read is read whole (the one read, readOnce); a stale one reads only the paragraphs that
   changed (and the filled-in answers), stamped on the version the server holds */
async function readGateRead(c){
  const st = await readGateState(c, { fresh: true });
  if (readGateOk(st)) return true;
  try {
    if (st.state === 'none' || !(st.changed && st.changed.length) && !st.fillsChanged){
      if (typeof readOnce === 'function') await readOnce(c, { again: st.state === 'stale' });
      else if (typeof stkRun === 'function') await stkRun(c, { quiet: true });
    } else {
      const fills = st.fillsChanged ? '\n' + i18t('rg_fills_line') : '';
      const text = (st.changed || []).join('\n\n') + fills;
      await api('ai/breakdown', 'POST', { text: text.length >= 40 ? text : text + '\n' + (c.name || ''), contractId: c.id, delta: true }, { quiet: true });
    }
  } catch (e){ toast(i18t('rg_failed', { why: (e && e.message) || '' }), 'err'); readGateForget(c.id); return false; }
  readGateForget(c.id);
  const after = await readGateState(c, { fresh: true });
  if (!readGateOk(after)){ toast(readGateSay(after), 'warn'); return false; }
  return true;
}
const READ_GATE_API = { READ_GATE_KEEP_MS, readGateOn, readGateForget, readGateState, readGateOk, readGateSay, readGateAsk, readGateSheet, readGateRead };
if (typeof window !== 'undefined') Object.assign(window, READ_GATE_API);
