'use strict';
/* THE FREEZE WATCHDOG (Rule 16, the loop check, 8 Dec 2026). HaTi is ONE Node process: a loop that never ends holds every
   person, and the outside health check (render.yaml, /api/status) can only ask — it is answered by the very line that is
   stuck. So a second thread, which a stuck line cannot hold, watches a heartbeat the main line writes once a second; if it
   stops for HATI_FREEZE_RESTART_S seconds (default 120, 0 = off) the process is ended (SIGKILL — nothing can be said by a
   frozen line) and the host's restart brings it back clean. What it cannot do is say WHY: the cause is read from the log
   line it writes first and from the requests that were open. */
const { Worker, isMainThread, workerData } = require('node:worker_threads');

if (!isMainThread && workerData && workerData.hatiWatchdog) {
  const beat = new Int32Array(workerData.sab);
  const { limitMs, everyMs } = workerData;
  let last = Atomics.load(beat, 0), lastAt = Date.now(), prevTick = Date.now();
  setInterval(() => {
    const nowMs = Date.now();
    /* the whole machine was paused (a sleeping VM, a clock jump): our own tick came far too late, so nothing here proves the
       server froze — start counting again */
    const late = nowMs - prevTick > everyMs * 5 + 5000;
    prevTick = nowMs;
    const v = Atomics.load(beat, 0);
    if (v !== last) { last = v; lastAt = nowMs; return; }
    if (late) { lastAt = nowMs; return; }
    /* a job that is KNOWN to hold the line for a while (the daily backup) asked for time: wait it out, then count afresh */
    if (nowMs / 1000 < Atomics.load(beat, 1)) { lastAt = nowMs; return; }
    if (Date.now() - lastAt >= limitMs) {
      /* written straight to the log (a thread's own stream goes through the very line that is stuck); the end comes whatever
         happens to the writing */
      try { require('node:fs').writeSync(2, '[watchdog] the server has not answered for ' + Math.round((Date.now() - lastAt) / 1000) + ' s; ending it so the host restarts it\n'); }
      finally { process.kill(process.pid, 'SIGKILL'); }
    }
  }, everyMs);
}

let _beat = null;
/* A job that must hold the line on purpose (VACUUM INTO for the backup) asks the watchdog to wait `ms` before it counts. */
function watchdogGrace(ms) {
  if (!_beat) return false;
  Atomics.store(_beat, 1, Math.ceil((Date.now() + Math.max(0, Number(ms) || 0)) / 1000));
  return true;
}

/* Starts the watch. Returns false where it is off. `onBeat` is for tests only. */
function startWatchdog(opts) {
  const o = opts || {};
  const secs = o.seconds != null ? Number(o.seconds) : Number(process.env.HATI_FREEZE_RESTART_S == null ? 120 : process.env.HATI_FREEZE_RESTART_S);
  if (!Number.isFinite(secs) || secs <= 0) return false;
  const sab = new SharedArrayBuffer(8);
  const beat = new Int32Array(sab);
  const tick = setInterval(() => { Atomics.add(beat, 0, 1); }, o.beatMs || 1000);
  if (tick.unref) tick.unref();
  _beat = beat;
  const w = new Worker(__filename, { workerData: { hatiWatchdog: true, sab, limitMs: secs * 1000, everyMs: o.everyMs || 2000 } });
  if (w.unref) w.unref();
  w.on('error', () => { /* a watchdog that cannot start must not stop the server */ });
  return true;
}
module.exports = { startWatchdog, watchdogGrace };
