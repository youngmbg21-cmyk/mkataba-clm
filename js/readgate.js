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
/* ONE QUESTION FOR EVERY DOOR (user testing, 3 Dec 2026: "the top Share button was disabled while the Share link at
   the bottom of the panel worked"): a door holds when the company's read rule is on, OR when this contract's own first
   read is owed (contractReadOwed, what greys Share) — so no door is shut while the next one opens on the same paper */
const readGateOn = c => !!(typeof state !== 'undefined' && state && state.readGate) || (c ? readGateOwed(c) : false);
function readGateForget(cid){ if (cid == null) _rgState.clear(); else _rgState.delete(String(cid)); }
async function readGateState(c, o){
  const any = !!(o && o.any);
  if (!c || !(readGateOn() || any) || !(typeof API_MODE === 'function' && API_MODE())) return { state: 'ok', gate: false };
  const k = String(c.id), had = any ? null : _rgState.get(k);
  if (had && !(o && o.fresh) && Date.now() - had.at < READ_GATE_KEEP_MS) return had.st;
  if (typeof flushSaves === 'function') try { await flushSaves(); } catch (_){ /* the state is asked anyway */ }
  let st = null;
  try { st = await api('contracts/' + encodeURIComponent(k) + '/read-state' + (any ? '?any=1' : ''), 'GET', null, { quiet: true }); } catch (_){ st = null; }
  /* NOT KNOWN IS NOT READ (user testing, 2 Dec 2026: "Share is locked, but the More menu still lets you download it as
     PDF or Word"): a Word or PDF file has no server behind it to refuse, so a state HaTi could not ask holds the door
     and says so; Read now asks again */
  if (!st) return { state: 'unknown', gate: true };
  if (!any) _rgState.set(k, { at: Date.now(), st });
  return st;
}
const readGateOk = st => !st || !st.gate || st.state === 'ok' || st.state === 'read' || st.state === 'skipped';
/* the sentence a held door says */
const readGateSay = st => i18t(st && st.state === 'stale' ? 'srv_rg_stale' : st && st.state === 'unknown' ? 'rg_unknown' : 'srv_rg_first');
/* THE ONE ASK BEFORE A DOOR: true where it may open; otherwise the sheet that says why, with Read now (and, where Jambo
   cannot read, Send anyway… with a reason), and false */
/* ONE ANSWER TO "HAS JAMBO READ IT?" (user testing, 2 Dec 2026: "PDF and Word downloads work before Jambo's read, even
   though Share is locked"): Share stands grey while the new contract's own read is owed (contractReadOwed), so every
   door this asks for holds then too — never one door shut and the next one open on the same contract */
const readGateOwed = c => { try { return !!(c && typeof window.contractReadOwed === 'function' && window.contractReadOwed((typeof getContract === 'function' && getContract(c.id)) || c)); } catch (_){ return false; } };
async function readGateAsk(c){
  const st = await readGateState(c, { fresh: true });
  const owed = readGateOwed(c);
  if (readGateOk(st) && !owed) return true;
  readGateSheet(c, readGateOk(st) ? { state: 'none', gate: true } : st);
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
  if (readGateOk(st)){
    if (!readGateOwed(c)) return true;
    /* the server has its stamp but the contract's own read is still owed: that read, the one Share waits for */
    try { if (typeof readOnce === 'function') await readOnce(c); } catch (e){ toast(i18t('rg_failed', { why: (e && e.message) || '' }), 'err'); return false; }
    if (readGateOwed(c)){ toast(readGateSay({ state: 'none' }), 'warn'); return false; }
    try { if (typeof window.pdReadOnceRepaint === 'function') window.pdReadOnceRepaint(c.id, true); } catch (_){}
    return true;
  }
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
  try { if (typeof window.pdReadOnceRepaint === 'function') window.pdReadOnceRepaint(c.id, true); } catch (_){}
  return true;
}
/* JAMBO READS AGAIN BY HIMSELF, ONLY WHAT CHANGED (owner, 2 Dec 2026: "re-read only the paragraphs that changed … waits
   until you've stopped typing for a minute"): every save of a contract starts (or restarts) one quiet timer; when it
   runs out the server is asked what it holds — a read that went out of date reads only its changed paragraphs; a
   contract never read, one being read, a signed paper or one this reader may not act on is left alone. Nothing is said
   unless it fails; the Dossier's read line follows the server's state. */
const READ_AUTO_IDLE_MS = 60 * 1000;
const _readAuto = new Map();
function readAutoSoon(id){
  if (!id || typeof setTimeout !== 'function') return;
  clearTimeout(_readAuto.get(String(id)));
  _readAuto.set(String(id), setTimeout(() => { _readAuto.delete(String(id)); readAutoRun(String(id)).catch(() => {}); }, READ_AUTO_IDLE_MS));
}
async function readAutoRun(id){
  const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) return false;
  if (typeof window.mayActOn === 'function' && !window.mayActOn(c)) return false;
  if (typeof window.pd2Sealed === 'function' && window.pd2Sealed(c)) return false;
  if (typeof window.readOnceBusy === 'function' && window.readOnceBusy(c)) return false;
  if (typeof flushSaves === 'function') try { await flushSaves(); } catch (_){}
  readGateForget(id);
  /* EVERY SAVE, THE GATE ON OR OFF: the read's own state is asked (any), so Jambo keeps up with the words either way */
  const st = await readGateState(c, { fresh: true, any: true }).catch(() => null);
  if (!st || st.state !== 'stale') return false;
  const text = (st.changed || []).join('\n\n') + (st.fillsChanged ? '\n' + i18t('rg_fills_line') : '');
  if (!text.trim()) return false;
  try { await api('ai/breakdown', 'POST', { text: text.length >= 40 ? text : text + '\n' + (c.name || ''), contractId: c.id, delta: true }, { quiet: true }); }
  catch (_){ return false; }
  readGateForget(id);
  try { if (typeof window.pdReadOnceRepaint === 'function') window.pdReadOnceRepaint(id, true); } catch (_){}
  return true;
}
const READ_GATE_API = { readGateOwed, READ_AUTO_IDLE_MS, readAutoSoon, readAutoRun, READ_GATE_KEEP_MS, readGateOn, readGateForget, readGateState, readGateOk, readGateSay, readGateAsk, readGateSheet, readGateRead };
if (typeof window !== 'undefined') Object.assign(window, READ_GATE_API);
