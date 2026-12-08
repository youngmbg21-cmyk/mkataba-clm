/* ═══════════════════════════════════════════════════════════════════════════
   THE BRAIN — HaTi AS A NETWORK OF NEURONS (Young ruled 27 Sep 2026, over the
   "HaTi Brain" artifact: "Now go build and merge to main. Put it as a page
   before home")

   One brain, three ways to look at it. Every neuron carries three positions —
   A (the brain), W (wiring: clusters round the real parts of the code) and
   L (floors: page, browser, server, outside) — and what is drawn is a blend,
   so a switch is a glide. Six process flows send a signal from part to part;
   a part a flow LANDS on is named with its step number and stays named until
   the flow ends (the 27 Sep ruling: background sparks never flash a name).

   WHAT IS READ, NOT DRAWN: js/brainmap.js holds the catalogue and the reader;
   GET /api/brain answers where each part is in the code, the links between
   parts that the code really makes, and the code updates the server has seen
   (a new published name is a new part, drawn with its code name and a gold
   ring for BRAIN_NEW_DAYS). The page spends nothing, writes nothing and
   touches no contract. Not on the phone: below 768px the desktop shell is not
   drawn.
   ═══════════════════════════════════════════════════════════════════════════ */

const BRAIN_REG_COLOR = { see: '#A7E8D8', in: '#E0CB8F', read: '#86B8EA', ai: '#AC9CFA', nego: '#38CDB8', sign: '#62D291', wall: '#E4ECEA', time: '#F2B24C', out: '#F09274' };
const BRAIN_IDLE_COL = '#2F6C63';
const BRAIN_GOLD = '#F2B24C';
const BRAIN_NEW_DAYS = 7;          // a part born in the code keeps its gold ring this long
const BRAIN_PENDING_MAX = 12;      // new parts drawn at once; the rest are counted in the update
const BRAIN_STEP_S = 3.2, BRAIN_PULSE_S = .85;
const BRAIN_ZMIN = .6, BRAIN_ZMAX = 4;
/* the Wiring view: parts spread at an even spacing (STEP) until an area would
   reach DISC past its first part; a bigger area packs closer, never further out */
const BRAIN_WIRE_STEP = 24, BRAIN_WIRE_DISC = 270;
const BRAIN_LAY_Y = [168, 56, -56, -168];
const BRAIN_VIEWS = ['brain', 'wiring', 'floors'];
const BRAIN_TILT = [.2, .16, .46], BRAIN_SCALE = [1.38, .92, .72], BRAIN_CY = [.47, .47, .41];

const _brT = (k, v) => (typeof i18t === 'function' ? i18t(k, v) : k);
const _brTn = (k, n, v) => (typeof i18tn === 'function' ? i18tn(k, n, v) : k);
const _brEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---- per sitting, in memory ---- */
let _br = null;        // the running page: scene, player, camera
let _brMap = null;     // what GET /api/brain answered, for this sitting
let _brMapErr = '';
let _brView = 0;

/* ---------- small helpers ---------- */
function brRng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function brHexA(h, a){ const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
const _brSpr = {};
function brSprite(col){
  if (_brSpr[col]) return _brSpr[col];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.16, brHexA(col, .95)); gr.addColorStop(.42, brHexA(col, .32)); gr.addColorStop(1, brHexA(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (_brSpr[col] = c);
}
const brColOf = r => (r ? BRAIN_REG_COLOR[r] || BRAIN_IDLE_COL : BRAIN_IDLE_COL);
function brGauss(R){ return (R() + R() + R() - 1.5) / 1.5; }
function brD3(a, b){ const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
function brPairs(prev, cur){
  const out = [];
  if (prev.length * cur.length <= 8) prev.forEach(a => cur.forEach(b => out.push([a, b])));
  else cur.forEach((b, j) => out.push([prev[j % prev.length], b]));
  return out;
}
const brEase = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* ---------- the parts, as the page draws them ---------- */
function brPartLabel(p){ return p.pending ? p.code : _brT('brn_p_' + p.id); }
function brPartDesc(p){ return p.pending ? _brT('brn_pending') : _brT('brn_pd_' + p.id); }
/* The new parts the code grew lately: the born names of the newest updates,
   newest first, at most BRAIN_PENDING_MAX, each remembering its update. */
function brPendingParts(map){
  const out = [], seen = new Set(BRAIN_PARTS.map(p => p.code));
  const builds = (map && map.builds) || [];
  for (const b of builds){
    for (const n of ((b.diff && b.diff.born) || [])){
      if (seen.has(n.name) || out.length >= BRAIN_PENDING_MAX) continue;
      seen.add(n.name);
      out.push({ id: 'new:' + n.name, code: n.name, reg: n.reg || 'see', floor: n.floor == null ? 1 : n.floor, pending: true, file: n.file, build: b });
    }
  }
  return out;
}
function brIsNew(p){
  if (!p.build || !p.build.at) return false;
  return (Date.now() - Date.parse(p.build.at)) < BRAIN_NEW_DAYS * 86400000;
}

/* ---------- one brain, three arrangements ---------- */
function brRegionOf(x, y, z){
  const nx = x / 150, ny = y / 108, nz = z / 178;
  if (nz > 0.5) return ny > -0.05 ? 'ai' : 'see';
  if (nz < -0.55) return 'read';
  if (ny < -0.12 && Math.abs(nx) > 0.5 && nz > -0.5 && nz < 0.45) return 'nego';
  if (ny > 0.34 && nz > 0.08 && nz < 0.3) return 'sign';
  if (ny > 0.34 && nz > -0.17 && nz <= 0.08) return 'in';
  return null;
}
function brBuild(pending){
  const R = brRng(11), P = [];
  const add = (x, y, z, reg) => P.push({ A: [x, y, z], reg, heat: 0, s: .6 + R() * .8, x, y, z });
  let n = 0;
  while (n < 1120){
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = .8 + .2 * Math.sqrt(R());
    let x = s * Math.cos(th) * 150 * rr, y = u * 108 * rr, z = s * Math.sin(th) * 178 * rr;
    if (y < -62 + Math.max(0, -z - 60) * 0.15) continue;
    if (Math.abs(x) < 8 && y > -34) continue;
    const w = 1 + .05 * Math.sin(x * .09 + z * .02) * Math.sin(z * .085 + y * .06);
    x *= w; y *= w; z *= w; x += Math.sign(x) * 4;
    add(x, y, z, brRegionOf(x, y, z)); n++;
  }
  for (let i = 0; i < 130; i++){ const side = i % 2 ? 1 : -1; add(side * 36 + brGauss(R) * 18, -24 + brGauss(R) * 14, -8 + brGauss(R) * 42, 'wall'); }
  for (let i = 0; i < 180; i++){
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = .82 + .18 * R();
    const x = s * Math.cos(th) * 96 * rr; let y = u * 40 * rr; const z = s * Math.sin(th) * 54 * rr; y += Math.sin(x * .12) * 3;
    if (y > 22) continue; add(x, y - 80, z - 118, 'time');
  }
  for (let i = 0; i < 72; i++){ const a = R() * Math.PI * 2, r = 13 + R() * 6, y = -72 - R() * 100; add(Math.cos(a) * r, y, -50 + Math.sin(a) * r + (y + 72) * -0.08, 'out'); }

  const E = [], seen = new Set();
  for (let i = 0; i < P.length; i++){
    const best = [];
    for (let j = 0; j < P.length; j++){
      if (i === j) continue; const d = brD3(P[i].A, P[j].A); if (d > 30) continue;
      if (best.length < 2){ best.push([d, j]); best.sort((a, b) => a[0] - b[0]); } else if (d < best[1][0]){ best[1] = [d, j]; best.sort((a, b) => a[0] - b[0]); }
    }
    best.forEach(([, j]) => { const k = i < j ? i + '_' + j : j + '_' + i; if (!seen.has(k)){ seen.add(k); E.push([i, j]); } });
  }

  const cat = BRAIN_PARTS.map(p => Object.assign({}, p, { pending: false }));
  const all = cat.concat(pending || []);
  const byReg = {}; P.forEach((p, i) => { (byReg[p.reg || '_'] = byReg[p.reg || '_'] || []).push(i); });
  const HR = brRng(5), chosen = {}, hubs = [];
  all.forEach((h, idx) => {
    const pool = byReg[h.reg] || byReg.see; chosen[h.reg] = chosen[h.reg] || [];
    let best = null, bd = -1;
    for (let t = 0; t < 40; t++){ const p = P[pool[Math.floor(HR() * pool.length)]]; const md = chosen[h.reg].reduce((m, q) => Math.min(m, brD3(p.A, q)), 1e9); if (md > bd){ bd = md; best = p; } }
    chosen[h.reg].push(best.A); const k = h.reg === 'wall' ? 1 : 1.04;
    hubs.push(Object.assign(h, { idx, A: [best.A[0] * k, best.A[1] * k, best.A[2] * k], heat: 0, hold: 0, born: 1, ph: HR() * 6.28, x: 0, y: 0, z: 0 }));
  });

  const WR = brRng(23), C = {}, N = BRAIN_REGIONS.length;
  BRAIN_REGIONS.forEach((r, i) => { const y = 1 - (i + .5) / N * 2, rr = Math.sqrt(1 - y * y), th = i * 2.399963; C[r] = [Math.cos(th) * rr * 215, y * .85 * 190, Math.sin(th) * rr * 215]; });
  /* EACH AREA IS A DISC OF FIXED SIZE, HOWEVER MANY PARTS IT HOLDS
     (owner-reported 14 Nov 2026: "whenever i go to wiring page, the whole
     platform breaks", then "still freezing"). The spiral grew 12 units with
     every part, so with 119 parts in one area its outer ring stood 1,450 units
     out while the camera stands at 820: parts fell behind the camera, their
     links were drawn to points 1.8 million pixels away, and every frame took
     three times as long (50 ms on a sharp screen, measured). Now the parts
     spiral at the square root of their place (the sunflower's even packing),
     at today's spacing while an area fits its disc, closer once it would not:
     a new part never pushes an area past the disc. */
  const cnt = {}, tot = {};
  hubs.forEach(h => { tot[h.reg] = (tot[h.reg] || 0) + 1; });
  hubs.forEach(h => {
    const c = C[h.reg] || C.see; cnt[h.reg] = (cnt[h.reg] || 0) + 1; const k = cnt[h.reg], a = k * 2.4 + h.idx, rad = 26 + Math.min(BRAIN_WIRE_STEP, BRAIN_WIRE_DISC / Math.sqrt(Math.max(1, tot[h.reg] - 1))) * Math.sqrt(k - 1);
    h.W = [c[0] + Math.cos(a) * rad, c[1] + ((k % 3) - 1) * 30 + brGauss(WR) * 8, c[2] + Math.sin(a) * rad];
  });
  const COL = { in: -205, read: -150, see: -95, ai: -40, nego: 10, sign: 60, time: 110, wall: 160, out: 205 }, lc = {};
  hubs.forEach(h => {
    const fl = Math.max(0, Math.min(BRAIN_FLOORS - 1, h.floor | 0)), key = fl + h.reg; lc[key] = (lc[key] || 0) + 1; const k = lc[key];
    h.L = [(COL[h.reg] || 0) + ((k % 2) ? -1 : 1) * k * 9, BRAIN_LAY_Y[fl], -95 + ((h.idx * 53) % 190) + brGauss(WR) * 10];
  });
  P.forEach(p => {
    let bi = 0, bd = 1e9; hubs.forEach((h, i) => { const d = brD3(p.A, h.A); if (d < bd){ bd = d; bi = i; } }); const h = hubs[bi];
    if (p.reg) p.W = [h.W[0] + brGauss(WR) * 30, h.W[1] + brGauss(WR) * 24, h.W[2] + brGauss(WR) * 30];
    else { const u = WR() * 2 - 1, th = WR() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = 150 + WR() * 190; p.W = [s * Math.cos(th) * rr, u * rr * .8, s * Math.sin(th) * rr]; }
    const lx = h.L[0] + brGauss(WR) * 44, lz = h.L[2] + brGauss(WR) * 40;
    p.L = [Math.max(-238, Math.min(238, lx)), h.L[1] + brGauss(WR) * 2, Math.max(-148, Math.min(148, lz))];
  });
  hubs.forEach(h => { h.nb = []; P.forEach((p, i) => { const d = brD3(h.A, p.A); if (d < 48) h.nb.push([i, 1 - d / 48]); }); });
  const labA = BRAIN_REGIONS.map(r => {
    const ids = byReg[r] || []; let x = 0, y = 0, z = 0; ids.forEach(i => { x += P[i].A[0]; y += P[i].A[1]; z += P[i].A[2]; });
    const L0 = ids.length || 1; x /= L0; y /= L0; z /= L0;
    if (r === 'wall') return [0, y - 10, z + 10];
    if (r === 'out') return [x + 40, y - 40, z];
    const L = Math.sqrt(x * x + y * y + z * z) || 1, push = (L + 46) / L, dy = r === 'sign' ? 16 : r === 'in' ? -6 : 0;
    return [x * push, y * push + dy, z * push];
  });
  const labW = BRAIN_REGIONS.map(r => [C[r][0] * 1.42, C[r][1] * 1.42 + 30, C[r][2] * 1.42]);
  const byId = {}; hubs.forEach(h => { byId[h.id] = h; });
  return { P, E, hubs, byId, labA, labW };
}

/* ---------- state for one sitting of the page ---------- */
function brFresh(){
  const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    S: brBuild(brPendingParts(_brMap)), RM,
    w: [1, 0, 0], wFrom: [1, 0, 0], wTo: [1, 0, 0], wT: 1,
    rot: -1.05, tiltOff: 0, autoRot: !RM, speed: 1, zoom: 1, panX: 0, panY: 0,
    W: 0, H: 0, T: 0, glowWall: 0, pulses: [], traces: [], reached: new Map(),
    player: { f: null, i: -1, t: 0, playing: false, done: false },
    upd: null, updT: 0, idleT: 0, idleH: 1.2, hover: null, drag: null, pinch: null, touches: new Map(),
    raf: 0, last: 0, cv: null, ctx: null, SC: 1, SZ: 1, CY: .47, cR: 1, sR: 0, cT: 1, sT: 0, PX: []
  };
}

/* ---------- flows ---------- */
function brFlare(h, str){
  const b = _br; h.heat = Math.max(h.heat, str);
  h.nb.forEach(([i, wt]) => { const p = b.S.P[i]; p.heat = Math.max(p.heat, str * wt); });
  if (h.floor === 2) b.glowWall = Math.max(b.glowWall, str);
}
function brStartStep(i){
  const b = _br, f = b.player.f; b.player.i = i; b.player.t = 0;
  b.S.hubs.forEach(h => { h.hold = 0; });
  const st = f.steps[i], prev = i > 0 ? f.steps[i - 1] : null;
  if (!prev) st.forEach(id => { const h = b.S.byId[id]; if (!h) return; brFlare(h, 1); h.hold = 1; b.reached.set(id, i + 1); });
  else brPairs(prev, st).forEach(([a, c]) => {
    const A = b.S.byId[a], B = b.S.byId[c]; if (!A || !B) return;
    if (a === c){ brFlare(B, 1); B.hold = 1; b.reached.set(c, i + 1); return; }
    b.pulses.push({ a, b: c, u: 0, kind: 'flow', step: i + 1 });
    if ((A.floor === 2) !== (B.floor === 2)) b.glowWall = 1;
  });
  brPaintSteps(); brPaintCap();
}
function brPlayFlow(f, from){
  const b = _br; if (!b) return;
  b.player.f = f; b.player.done = false; b.player.playing = true; b.upd = null;
  for (let k = b.pulses.length - 1; k >= 0; k--) if (b.pulses[k].kind === 'flow') b.pulses.splice(k, 1);
  b.traces = []; b.reached.clear(); b.S.hubs.forEach(h => { h.heat = 0; h.hold = 0; });
  const s = from || 0;
  for (let i = 0; i < s; i++) f.steps[i].forEach(id => b.reached.set(id, i + 1));
  for (let i = 1; i < s; i++) brPairs(f.steps[i - 1], f.steps[i]).forEach(([a, c]) => { if (a !== c) b.traces.push({ a, b: c }); });
  document.querySelectorAll('[data-br-flow]').forEach(x => x.setAttribute('aria-pressed', String(x.getAttribute('data-br-flow') === f.id)));
  document.querySelectorAll('[data-br-upd]').forEach(x => x.setAttribute('aria-pressed', 'false'));
  const t = document.getElementById('br-fl-title'); if (t) t.textContent = _brT('brn_f_' + f.id);
  const l = document.getElementById('br-fl-lead'); if (l) l.textContent = _brT('brn_flead_' + f.id);
  brStartStep(s); brPaintPlay();
}
function brShowUpdate(u){
  const b = _br; if (!b || !u) return;
  b.upd = u; b.updT = 0;
  if (b.player.playing){ b.player.playing = false; brPaintPlay(); }
  b.S.hubs.forEach(h => { if (h.pending && h.build && h.build.key === u.key){ h.born = b.RM ? 1 : 0; h.heat = 1; } });
  ((u.diff && u.diff.edgesAdded) || []).forEach(([a, c], k) => setTimeout(() => {
    if (_br === b && b.upd === u && b.S.byId[a] && b.S.byId[c]) b.pulses.push({ a, b: c, u: 0, kind: 'upd' });
  }, b.RM ? 0 : 1400 + k * 450));
  document.querySelectorAll('[data-br-upd]').forEach(x => x.setAttribute('aria-pressed', String(x.getAttribute('data-br-upd') === u.key)));
  const dot = document.getElementById('br-cap-dot'); if (dot) dot.style.background = BRAIN_GOLD;
  const k = document.getElementById('br-cap-k'); if (k) k.textContent = brUpdName(u) + ' · ' + brDay(u.at);
  const t = document.getElementById('br-cap-t'); if (t) t.textContent = _brT('brn_upd_cap', { what: brUpdWhat(u) });
}

/* ---------- the updates, in words ---------- */
function brDay(iso){
  const d = new Date(iso); if (isNaN(d)) return '';
  try { return d.toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_){ globalThis.hatiQuiet?.('views/brain:brDay', _); return iso.slice(0, 10); }
}
function brUpdName(u){ return u.commit ? u.commit : _brT('brn_upd_code'); }
function brUpdTitle(u){ return u.diff && u.diff.first ? _brT('brn_upd_first') : (u.subject || _brT('brn_upd_code')); }
function brUpdWhat(u){
  const d = u.diff || {};
  if (d.first) return _brT('brn_upd_first_what', { p: u.parts, e: u.edges, n: u.published });
  const bits = [];
  const born = (d.born || []).length + (d.bornMore || 0), gone = (d.retired || []).length + (d.retiredMore || 0), add = (d.edgesAdded || []).length;
  if (born) bits.push(_brTn('brn_upd_born', born, { n: born }));
  if (gone) bits.push(_brTn('brn_upd_retired', gone, { n: gone }));
  if (add) bits.push(_brTn('brn_upd_links', add, { n: add }));
  if (d.edgesCut) bits.push(_brTn('brn_upd_cut', d.edgesCut, { n: d.edgesCut }));
  if ((d.lost || []).length) bits.push(_brT('brn_upd_lost', { names: d.lost.map(id => _brT('brn_p_' + id)).join(', ') }));
  return bits.join(' · ');
}

/* ---------- the frame loop ---------- */
function brUpdate(dt){
  const b = _br, S = b.S;
  b.T += dt;
  if (b.autoRot && !b.drag) b.rot += dt * .07;
  if (b.wT < 1){ b.wT = Math.min(1, b.wT + dt / 1.3); const e = brEase(b.wT); b.w = [0, 1, 2].map(i => b.wFrom[i] + (b.wTo[i] - b.wFrom[i]) * e); }
  const [a, c, l] = b.w;
  for (const p of S.P){ p.x = p.A[0] * a + p.W[0] * c + p.L[0] * l; p.y = p.A[1] * a + p.W[1] * c + p.L[1] * l; p.z = p.A[2] * a + p.W[2] * c + p.L[2] * l; }
  for (const h of S.hubs){
    const dx = Math.cos(b.T * .45 + h.ph) * 7 * c, dy = Math.sin(b.T * .5 + h.ph * 1.3) * 6 * c, dz = Math.sin(b.T * .4 + h.ph) * 7 * c;
    let x = h.A[0] * a + h.W[0] * c + h.L[0] * l + dx, y = h.A[1] * a + h.W[1] * c + h.L[1] * l + dy, z = h.A[2] * a + h.W[2] * c + h.L[2] * l + dz;
    if (h.born < 1){ h.born = Math.min(1, h.born + dt / 1.6); const e = brEase(h.born); x *= e; y = -10 + (y + 10) * e; z *= e; h.heat = Math.max(h.heat, 1 - h.born * .3); }
    h.x = x; h.y = y; h.z = z;
  }
  const pl = b.player;
  if (pl.playing){
    pl.t += dt * b.speed;
    if (pl.t >= BRAIN_STEP_S){
      if (pl.i < pl.f.steps.length - 1) brStartStep(pl.i + 1);
      else { pl.playing = false; pl.done = true; S.hubs.forEach(h => { h.hold = 0; }); brPaintSteps(); brPaintCap(); brPaintPlay(); }
    }
  }
  for (let k = b.pulses.length - 1; k >= 0; k--){
    const p = b.pulses[k];
    p.u += dt * (p.kind === 'flow' ? b.speed / BRAIN_PULSE_S : p.kind === 'upd' ? 1 / 1.1 : 1 / 1.6);
    if (p.u >= 1){
      const h = S.byId[p.b];
      if (h){ brFlare(h, p.kind === 'idle' ? .35 : 1); if (p.kind === 'flow'){ h.hold = 1; b.reached.set(p.b, p.step); b.traces.push({ a: p.a, b: p.b }); } }
      b.pulses.splice(k, 1);
    }
  }
  const dP = Math.pow(.16, dt), dH = Math.pow(.3, dt);
  for (const p of S.P){ if (p.heat > .002) p.heat *= dP; else p.heat = 0; }
  S.hubs.forEach(h => { h.heat *= dH; if (h.hold) h.heat = Math.max(h.heat, .62 + .12 * Math.sin(b.T * 5)); else if (b.reached.has(h.id)) h.heat = Math.max(h.heat, .2); });
  b.glowWall *= Math.pow(.25, dt);
  if (b.upd) b.updT += dt;
  if (!b.RM){
    b.idleT -= dt;
    if (b.idleT <= 0){ b.idleT = .12 + Math.random() * .2; const i = Math.floor(Math.random() * S.P.length); S.P[i].heat = Math.max(S.P[i].heat, .55); }
    b.idleH -= dt;
    if (b.idleH <= 0){
      b.idleH = (pl.playing ? 5 : 2.2) + Math.random() * 1.5;
      const x = S.hubs[Math.floor(Math.random() * S.hubs.length)].id, y = S.hubs[Math.floor(Math.random() * S.hubs.length)].id;
      if (x !== y) b.pulses.push({ a: x, b: y, u: 0, kind: 'idle' });
    }
  }
}
function brPj(x, y, z){
  const b = _br;
  const x1 = x * b.cR - z * b.sR, z1 = x * b.sR + z * b.cR, y2 = y * b.cT - z1 * b.sT, z2 = y * b.sT + z1 * b.cT, f = 820 / (820 - z2);
  return [b.W / 2 + b.panX + x1 * f * b.SC, b.H * b.CY + b.panY - y2 * f * b.SC, f, z2];
}
function brCtrl(A, B){
  const w = _br.w, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2;
  const ca = [mx * .5, my * .5 - 12, mz * .5], cw = [(A.x + B.x) * .32, (A.y + B.y) * .32, (A.z + B.z) * .32], cl = [mx, my, mz + (Math.abs(A.y - B.y) < 4 ? -30 : 0)];
  return { x: ca[0] * w[0] + cw[0] * w[1] + cl[0] * w[2], y: ca[1] * w[0] + cw[1] * w[1] + cl[1] * w[2], z: ca[2] * w[0] + cw[2] * w[1] + cl[2] * w[2] };
}
function brBez(a, c, b, u){ const v = 1 - u; return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y, z: v * v * a.z + 2 * v * u * c.z + u * u * b.z }; }
/* A point at or behind the camera (f ≤ 0, or so near it that f runs away)
   is never drawn to: a line to it is millions of pixels long and stalls the
   frame. Such a curve is left out whole rather than drawn wrong. */
const BRAIN_F_MAX = 8;
function brCurve(A, C, B){
  const ctx = _br.ctx, pts = [];
  for (let k = 0; k <= 16; k++){ const pt = k ? brBez(A, C, B, k / 16) : A, q = brPj(pt.x, pt.y, pt.z); if (!(q[2] > 0 && q[2] < BRAIN_F_MAX)) return; pts.push(q); }
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
  ctx.stroke();
}
function brDraw(){
  const b = _br, S = b.S, ctx = b.ctx, w = b.w, W = b.W, H = b.H;
  ctx.clearRect(0, 0, W, H);
  const tilt = Math.max(-.2, Math.min(1.1, BRAIN_TILT[0] * w[0] + BRAIN_TILT[1] * w[1] + BRAIN_TILT[2] * w[2] + b.tiltOff));
  b.cR = Math.cos(b.rot); b.sR = Math.sin(b.rot); b.cT = Math.cos(tilt); b.sT = Math.sin(tilt);
  b.SC = Math.min(W, H * 1.15) / 600 * (BRAIN_SCALE[0] * w[0] + BRAIN_SCALE[1] * w[1] + BRAIN_SCALE[2] * w[2]);
  b.CY = BRAIN_CY[0] * w[0] + BRAIN_CY[1] * w[1] + BRAIN_CY[2] * w[2];
  b.SC *= b.zoom; b.SZ = b.SC / Math.pow(b.zoom, .65);   // zoom spreads neurons apart more than it grows them
  const P = S.P, PX = b.PX, SZ = b.SZ;
  for (let i = 0; i < P.length; i++) PX[i] = brPj(P[i].x, P[i].y, P[i].z);
  S.hubs.forEach(h => { h.p = brPj(h.x, h.y, h.z); });

  if (w[2] > .02) BRAIN_LAY_Y.forEach((y, li) => {
    const cs = [[-245, -155], [245, -155], [245, 155], [-245, 155]].map(([x, z]) => brPj(x, y, z));
    ctx.beginPath(); cs.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
    const wall = li === 2, g = wall ? b.glowWall : 0;
    ctx.fillStyle = wall ? 'rgba(228,236,234,' + ((.035 + g * .07) * w[2]) + ')' : 'rgba(120,200,190,' + (.03 * w[2]) + ')'; ctx.fill();
    ctx.strokeStyle = wall ? 'rgba(228,236,234,' + ((.28 + g * .6) * w[2]) + ')' : 'rgba(150,215,205,' + (.16 * w[2]) + ')'; ctx.lineWidth = wall ? 1.2 + g * 1.5 : 1; ctx.stroke();
  });

  ctx.lineWidth = .6; ctx.strokeStyle = 'rgba(120,200,188,.075)'; ctx.beginPath();
  S.E.forEach(([i, j]) => { const p = P[i], q = P[j], dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z; if (dx * dx + dy * dy + dz * dz > 4900) return; ctx.moveTo(PX[i][0], PX[i][1]); ctx.lineTo(PX[j][0], PX[j][1]); });
  ctx.stroke();

  ctx.globalCompositeOperation = 'lighter';
  S.E.forEach(([i, j]) => {
    const h = Math.max(P[i].heat, P[j].heat); if (h < .18) return;
    const p = P[i], q = P[j], dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z; if (dx * dx + dy * dy + dz * dz > 4900) return;
    ctx.strokeStyle = brHexA(brColOf(p.reg || q.reg), h * .55); ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(PX[i][0], PX[i][1]); ctx.lineTo(PX[j][0], PX[j][1]); ctx.stroke();
  });
  /* The links the CODE makes (read by GET /api/brain), drawn in the Wiring view. */
  if (w[1] > .05 && _brMap && _brMap.edges){
    ctx.strokeStyle = 'rgba(150,215,205,' + (.16 * w[1]) + ')'; ctx.lineWidth = .9;
    _brMap.edges.forEach(([x, y]) => { const A = S.byId[x], B = S.byId[y]; if (A && B) brCurve(A, brCtrl(A, B), B); });
  }
  b.traces.forEach(t => { const A = S.byId[t.a], B = S.byId[t.b]; if (!A || !B) return; ctx.strokeStyle = brHexA(brColOf(B.reg), .3); ctx.lineWidth = 1.4; brCurve(A, brCtrl(A, B), B); });
  if (b.upd){
    ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(242,178,76,' + (b.updT < 6 ? .55 : .22) + ')'; ctx.lineWidth = 1.4;
    ((b.upd.diff && b.upd.diff.edgesAdded) || []).forEach(([x, y]) => { const A = S.byId[x], B = S.byId[y]; if (A && B) brCurve(A, brCtrl(A, B), B); });
    ctx.setLineDash([]);
  }
  const round = b.zoom > 1.3;
  for (let i = 0; i < P.length; i++){
    const p = P[i], q = PX[i], df = Math.max(0, Math.min(1, (q[3] + 260) / 520)), col = brColOf(p.reg), sz = (1 + p.s * 1.2) * q[2] * SZ * 1.05;
    ctx.globalAlpha = (p.reg ? .3 : .22) + .5 * df; ctx.fillStyle = col;
    if (round){ ctx.beginPath(); ctx.arc(q[0], q[1], sz * .55, 0, 6.283); ctx.fill(); } else ctx.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz);
    if (p.heat > .12){ ctx.globalAlpha = Math.min(1, p.heat); const s = (5 + p.heat * 16) * q[2] * SZ; ctx.drawImage(brSprite(col), q[0] - s / 2, q[1] - s / 2, s, s); }
  }
  ctx.globalAlpha = 1;
  const found = id => !_brMap || !_brMap.parts || !_brMap.parts[id] || _brMap.parts[id].found;
  S.hubs.forEach(h => {
    const q = h.p, col = brColOf(h.reg), df = Math.max(0, Math.min(1, (q[3] + 260) / 520)), base = (7 + 2 * w[1]) * q[2] * SZ;
    ctx.globalAlpha = (.45 + .45 * df) * (.2 + .8 * h.born) * (h.pending || found(h.id) ? 1 : .35);
    ctx.drawImage(brSprite(col), q[0] - base, q[1] - base, base * 2, base * 2);
    if (h.heat > .05){ ctx.globalAlpha = Math.min(1, h.heat); const s = (14 + h.heat * 46) * q[2] * SZ; ctx.drawImage(brSprite(col), q[0] - s / 2, q[1] - s / 2, s, s); }
    if (b.hover === h){ ctx.globalAlpha = 1; const s = 34 * q[2] * SZ; ctx.drawImage(brSprite(col), q[0] - s / 2, q[1] - s / 2, s, s); }
  });
  ctx.globalAlpha = 1;
  b.pulses.forEach(p => {
    const A = S.byId[p.a], B = S.byId[p.b]; if (!A || !B) return;
    const C = brCtrl(A, B), col = p.kind === 'upd' ? BRAIN_GOLD : brColOf(B.reg), u = p.u < .5 ? 2 * p.u * p.u : 1 - Math.pow(-2 * p.u + 2, 2) / 2, strong = p.kind !== 'idle';
    for (let k = 10; k >= 0; k--){
      const pt = brBez(A, C, B, Math.max(0, u - k * .022)), q = brPj(pt.x, pt.y, pt.z), s = (strong ? 22 : 12) * (1 - k / 12) * q[2] * SZ;
      ctx.globalAlpha = (strong ? 1 : .45) * (1 - k / 11); ctx.drawImage(brSprite(col), q[0] - s / 2, q[1] - s / 2, s, s);
    }
  });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  S.hubs.forEach(h => {
    if (!h.pending || !brIsNew(h)) return;
    const q = h.p, r = (10 + 2 * Math.sin(b.T * 2.4)) * q[2] * SZ * .9;
    ctx.strokeStyle = 'rgba(242,178,76,' + (.55 + .25 * Math.sin(b.T * 2.4)) + ')'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, Math.PI * 2); ctx.stroke();
    if (h.born < 1){ const rr = (12 + h.born * 70) * q[2] * SZ; ctx.strokeStyle = 'rgba(242,178,76,' + (1 - h.born) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], rr, 0, Math.PI * 2); ctx.stroke(); }
  });
  brDrawLabels();
}
const _brTw = {};
function brTw(s, font){ const k = font + s; if (_brTw[k] == null){ _br.ctx.font = font; _brTw[k] = _br.ctx.measureText(s).width; } return _brTw[k]; }
function brRRect(x, y, w0, h0, r){ const ctx = _br.ctx; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w0, y, x + w0, y + h0, r); ctx.arcTo(x + w0, y + h0, x, y + h0, r); ctx.arcTo(x, y + h0, x, y, r); ctx.arcTo(x, y, x + w0, y, r); ctx.closePath(); }
const BR_FONT = 'Geist, "IBM Plex Sans", system-ui, sans-serif', BR_MONO = '"Geist Mono", Geist, ui-monospace, monospace';
function brDrawLabels(){
  const b = _br, S = b.S, ctx = b.ctx, w = b.w, small = b.W < 560;
  ctx.textBaseline = 'middle';
  if (w[2] > .3) BRAIN_LAY_Y.forEach((y, li) => {
    const q = brPj(-245, y, 155), al = (w[2] - .3) / .7;
    ctx.textAlign = 'left'; ctx.font = '600 12px ' + BR_FONT;
    ctx.fillStyle = li === 2 ? 'rgba(240,246,244,' + (.95 * al) + ')' : 'rgba(200,228,222,' + (.85 * al) + ')';
    ctx.fillText(_brT('brn_floor_' + li), Math.max(10, q[0] - 4), q[1] + 14);
    if (!small){ ctx.font = '400 11px ' + BR_FONT; ctx.fillStyle = 'rgba(143,179,172,' + (.85 * al) + ')'; ctx.fillText(_brT('brn_floor_s_' + li), Math.max(10, q[0] - 4), q[1] + 29); }
  });
  const rh = {}; S.hubs.forEach(h => { rh[h.reg] = Math.max(rh[h.reg] || 0, h.heat); });
  const la = 1 - w[2];
  if (la > .05) BRAIN_REGIONS.forEach((r, i) => {
    const A = S.labA[i], B = S.labW[i], k = w[1] / ((w[0] + w[1]) || 1);
    const q = brPj(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k), df = Math.max(0, Math.min(1, (q[3] + 300) / 600)), lit = Math.min(1, (rh[r] || 0) * 1.3);
    const brain = w[0] >= w[1], nm = brain ? _brT('brn_rb_' + r) : _brT('brn_r_' + r);
    ctx.textAlign = 'center'; ctx.font = '600 11px ' + BR_FONT; ctx.fillStyle = brHexA(BRAIN_REG_COLOR[r], (.35 + .4 * df + .25 * lit) * la);
    ctx.fillText(nm.toUpperCase(), q[0], q[1]);
    if (brain && !small){ ctx.font = '400 11px ' + BR_FONT; ctx.fillStyle = brHexA('#C9DAD6', (.3 + .35 * df + .3 * lit) * la); ctx.fillText(_brT('brn_r_' + r), q[0], q[1] + 14); }
  });
  const wiring = w[1] > .5;
  const inUpd = h => b.upd && h.pending && h.build && h.build.key === b.upd.key;
  const list = S.hubs.filter(h => wiring || b.reached.has(h.id) || h === b.hover || h.born < 1 || inUpd(h)).sort((x, y) => (x.hold - y.hold) || (x.p[3] - y.p[3]));
  list.forEach(h => {
    const q = h.p, df = Math.max(0, Math.min(1, (q[3] + 260) / 520));
    const now = !!h.hold || h === b.hover || h.born < 1, onPath = b.reached.has(h.id), hot = now || (inUpd(h) && b.updT < 6);
    if (wiring && !hot && !onPath && (small || df < .45)) return;
    const name = wiring || h.pending ? h.code : brPartLabel(h), num = onPath ? b.reached.get(h.id) : 0;
    const font = wiring || h.pending ? '500 10.5px ' + BR_MONO : (hot ? '600 12.5px ' : '500 11px ') + BR_FONT, nfont = '600 10.5px ' + BR_MONO;
    const nw = num ? brTw(String(num), nfont) + 10 : 0, wd = brTw(name, font) + 14 + nw, hg = hot ? 22 : 19, x = q[0] + 10 * q[2] * b.SZ, y = q[1] - hg / 2;
    ctx.globalAlpha = hot ? 1 : onPath ? .85 : .35 + .55 * df;
    ctx.fillStyle = hot ? 'rgba(4,22,21,.92)' : 'rgba(4,22,21,.66)'; brRRect(x, y, wd, hg, 4); ctx.fill();
    ctx.strokeStyle = h.pending && brIsNew(h) ? 'rgba(242,178,76,.9)' : brHexA(brColOf(h.reg), hot ? .95 : onPath ? .5 : .35); ctx.lineWidth = hot ? 1.4 : 1; ctx.stroke();
    if (num){
      ctx.fillStyle = brHexA(brColOf(h.reg), hot ? 1 : .7); brRRect(x + 3, y + 3, nw - 4, hg - 6, 3); ctx.fill();
      ctx.font = nfont; ctx.textAlign = 'center'; ctx.fillStyle = '#04191A'; ctx.fillText(String(num), x + 1 + nw / 2, y + hg / 2 + .5);
    }
    ctx.font = font; ctx.textAlign = 'left'; ctx.fillStyle = hot ? '#FFFFFF' : onPath ? '#D5E4E0' : '#C9DAD6'; ctx.fillText(name, x + 7 + nw, y + hg / 2 + .5);
  });
  ctx.globalAlpha = 1;
}
/* THE LOOP STOPS ITSELF when the page is left: a canvas no longer in the
   document, or another view, ends it on the next frame. */
function brFrame(now){
  const b = _br;
  if (!b || !b.cv || !b.cv.isConnected || (typeof state !== 'undefined' && state && state.view !== 'brain')){ if (b) b.raf = 0; return; }
  const dt = Math.min(.05, (now - b.last) / 1000); b.last = now;
  brUpdate(dt); if (_brView === BRAIN_LANES_VIEW) brLanesFrame(); else if (_brView === BRAIN_STACK_VIEW) brStackFrame(dt); else brDraw();
  b.raf = requestAnimationFrame(brFrame);
}

/* ---------- zoom, turn, press ---------- */
function brZoomAt(k, sx, sy){
  const b = _br, nz = Math.max(BRAIN_ZMIN, Math.min(BRAIN_ZMAX, b.zoom * k)); k = nz / b.zoom; if (k === 1) return;
  const rx = sx - (b.W / 2 + b.panX), ry = sy - (b.H * b.CY + b.panY);
  b.panX = sx - b.W / 2 - rx * k; b.panY = sy - b.H * b.CY - ry * k; b.zoom = nz;
  if (b.zoom <= 1.001){ b.panX *= .6; b.panY *= .6; }
  const lim = Math.max(b.W, b.H) * b.zoom * .6; b.panX = Math.max(-lim, Math.min(lim, b.panX)); b.panY = Math.max(-lim, Math.min(lim, b.panY));
  brPaintZoom();
}
function brZoomReset(){ const b = _br; b.zoom = 1; b.panX = 0; b.panY = 0; brPaintZoom(); }
function brHubAt(mx, my, r){ let best = null, bd = r; _br.S.hubs.forEach(h => { if (!h.p) return; const d = Math.hypot(h.p[0] - mx, h.p[1] - my); if (d < bd){ bd = d; best = h; } }); return best; }
function brLocal(e){ const r = _br.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function brPinchState(){ const [a, c] = [..._br.touches.values()]; return { d: Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, mx: (a[0] + c[0]) / 2, my: (a[1] + c[1]) / 2 }; }
function brFlowsOf(id){ return BRAIN_FLOWS.filter(f => f.steps.some(s => s.includes(id))); }
function brPress(h){
  const b = _br, f = brFlowsOf(h.id)[0];
  if (f && (!b.player.f || !b.player.f.steps.some(s => s.includes(h.id)))) brPlayFlow(f);
  else if (h.pending && h.build) brShowUpdate(h.build);
  else brFlare(h, 1);
}
function brShowTip(h, mx, my){
  const tip = document.getElementById('br-tip'); if (!tip) return;
  const b = _br, where = _brMap && _brMap.parts && _brMap.parts[h.id];
  const loc = h.pending ? _brT('brn_tip_where', { file: h.file || '', line: '' }).replace(/,\s*$/, '')
    : where ? (where.found ? _brT('brn_tip_where', { file: where.file, line: where.line }) : _brT('brn_tip_missing')) : '';
  const nf = brFlowsOf(h.id).length;
  tip.innerHTML = '<b>' + _brEsc(brPartLabel(h)) + '</b><code>' + _brEsc(h.code) + '</code>'
    + '<div class="br-tip-d">' + _brEsc(brPartDesc(h)) + '</div>'
    + '<div class="br-tip-r">' + _brEsc(_brT('brn_r_' + h.reg)) + ' · ' + _brEsc(_brT('brn_rb_' + h.reg)) + ' · ' + _brEsc(_brT('brn_floor_' + Math.max(0, Math.min(3, h.floor | 0))))
    + (nf ? ' · ' + _brEsc(_brTn('brn_tip_in_flows', nf, { n: nf })) : '') + '</div>'
    + (loc ? '<div class="br-tip-f">' + _brEsc(loc) + '</div>' : '')
    + (h.pending && h.build ? '<span class="br-tip-n">' + _brEsc(_brT('brn_new_in', { build: brUpdName(h.build), date: brDay(h.build.at) })) + '</span>' : '');
  tip.hidden = false;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.min(b.W - tw - 8, mx + 14) + 'px'; tip.style.top = Math.max(8, Math.min(b.H - th - 8, my - th - 10)) + 'px';
}
function brWireCanvas(cv){
  if (!cv || cv.dataset.brBound) return;
  cv.dataset.brBound = '1';
  const tip = () => document.getElementById('br-tip');
  cv.addEventListener('pointerdown', e => {
    const b = _br, [mx, my] = brLocal(e); b.touches.set(e.pointerId, [mx, my]);
    try { cv.setPointerCapture(e.pointerId); } catch (_){ globalThis.hatiQuiet?.('views/brain:brWireCanvas', _);}
    if (b.touches.size === 2){ b.drag = null; b.pinch = brPinchState(); if (tip()) tip().hidden = true; return; }
    if (b.touches.size > 2) return;
    b.hover = brHubAt(mx, my, e.pointerType === 'touch' ? 26 : 16);   // a finger has no hover, so find what it pressed on
    b.drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.classList.add('is-drag');
  });
  cv.addEventListener('pointermove', e => {
    const b = _br, [mx, my] = brLocal(e);
    if (b.touches.has(e.pointerId)) b.touches.set(e.pointerId, [mx, my]);
    if (b.pinch && b.touches.size >= 2){ const n = brPinchState(); brZoomAt(n.d / b.pinch.d, n.mx, n.my); b.panX += n.mx - b.pinch.mx; b.panY += n.my - b.pinch.my; b.pinch = n; return; }
    if (b.drag){
      const dx = e.clientX - b.drag.x, dy = e.clientY - b.drag.y; b.drag.x = e.clientX; b.drag.y = e.clientY; b.drag.moved += Math.abs(dx) + Math.abs(dy);
      /* THE FACE FOLLOWS THE FINGER (Young, 27 Sep 2026: "Why does it drag the
         opposite way"): the side facing you sits at +z, and brPj puts it at
         x1 = x·cos − z·sin, so a LARGER turn moves it LEFT — the turn has to
         shrink as the pointer goes right. The tilt already followed it. */
      if (b.drag.moved > 4){ b.rot -= dx * .006; b.tiltOff = Math.max(-.5, Math.min(.8, b.tiltOff + dy * .004)); if (tip()) tip().hidden = true; }
      return;
    }
    if (e.pointerType === 'touch') return;
    b.hover = brHubAt(mx, my, 16); if (b.hover) brShowTip(b.hover, mx, my); else if (tip()) tip().hidden = true;
  });
  const end = e => {
    const b = _br, wasPinch = !!b.pinch; b.touches.delete(e.pointerId);
    if (b.touches.size < 2) b.pinch = null;
    if (wasPinch){ b.drag = null; cv.classList.remove('is-drag'); return; }
    if (b.touches.size) return;
    const click = b.drag && b.drag.moved < 6; b.drag = null; cv.classList.remove('is-drag');
    if (click && b.hover){ if (e.pointerType === 'touch'){ const [mx, my] = brLocal(e); brShowTip(b.hover, mx, my); } brPress(b.hover); }
    else if (click && e.pointerType === 'touch'){ b.hover = null; if (tip()) tip().hidden = true; }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch'){ _br.hover = null; if (tip()) tip().hidden = true; } });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [mx, my] = brLocal(e); brZoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0015)), mx, my); }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => cv.addEventListener(t, e => e.preventDefault()));   // Safari's own page pinch must not take over
  cv.addEventListener('dblclick', e => { const [mx, my] = brLocal(e); if (_br.zoom > 1.4) brZoomReset(); else brZoomAt(2, mx, my); });
}
function brSetView(k){
  const b = _br, was = _brView; _brView = k; if (!b) return;
  const lanes = k === BRAIN_LANES_VIEW, stack = k === BRAIN_STACK_VIEW;
  /* the lanes and the stack are drawn over the stage; the canvas keeps the arrangement it had */
  if (!lanes && !stack){ b.wFrom = b.w.slice(); b.wTo = [0, 0, 0]; b.wTo[k] = 1; b.wT = b.RM ? 1 : 0; if (b.RM) b.w = b.wTo.slice(); }
  const root = document.querySelector('[data-br-root]'); if (root){ root.classList.toggle('is-lanes', lanes); root.classList.toggle('is-stack', stack); }
  const host = document.getElementById('br-lanes'); if (host){ host.hidden = !lanes; if (!lanes){ host.innerHTML = ''; host.dataset.key = ''; } }
  /* the stack's stage and its panel come and go together; the Brain's own
     panel (flows, steps, updates) is put back, untouched, when Stack is left */
  const sk = document.getElementById('br-stack'); if (sk){ sk.hidden = !stack; if (!stack) sk.innerHTML = ''; }
  const sp = document.getElementById('br-stk-panel'); if (sp){ sp.hidden = !stack; if (!stack) sp.innerHTML = ''; }
  if (!stack) brStackTip(null);
  document.querySelectorAll('[data-br-view]').forEach(x => x.setAttribute('aria-pressed', String(+x.getAttribute('data-br-view') === k)));
  const t = document.getElementById('br-ov-t'); if (t) t.textContent = _brT('brn_ov_' + BR_VIEW_KEYS[k]);
  const h = document.querySelector('.br-bar .hint'); if (h) h.textContent = _brT(lanes ? 'brn_hint_lanes' : stack ? 'brn_hint_stack' : 'brn_hint');
  if (stack){ if (was !== k){ const pn = document.getElementById('br-panel'); if (pn) pn.scrollTop = 0; } brStackPaint(); }
  else if (!lanes) brPaintUpdates();
  brPbClose();
  brPaintSteps();
  if (!stack){ brPaintCap(); }
  brPaintPlay();
  if (was !== k && (stack || was === BRAIN_STACK_VIEW) && typeof placeSave === 'function') placeSave();
}

/* ---------- the page's own furniture ---------- */
function brFlowTone(f){ const c = {}; f.steps.forEach(s => s.forEach(id => { const p = BRAIN_PARTS.find(x => x.id === id); if (p) c[p.reg] = (c[p.reg] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'see'; }
function brFlowsHtml(){
  return BRAIN_FLOWS.map(f => '<button class="br-flow" type="button" data-br-flow="' + f.id + '" aria-pressed="false"><i style="background:' + BRAIN_REG_COLOR[brFlowTone(f)] + '"></i>'
    + '<span><b>' + _brEsc(_brT('brn_f_' + f.id)) + '</b><small>' + _brEsc(_brT('brn_fs_' + f.id)) + '</small></span>'
    + '<span class="br-flow-n">' + _brEsc(_brTn('brn_steps_n', f.steps.length, { n: f.steps.length })) + '</span></button>').join('');
}
function brStepTags(st, fid, i){
  const gaps = (_brMap && _brMap.flowGaps) || [];
  return st.map(id => {
    const p = BRAIN_PARTS.find(x => x.id === id); if (!p) return '';
    const gone = gaps.some(g => g.flow === fid && g.step === i + 1 && g.part === id);
    return '<span class="br-tag' + (gone ? ' is-gone' : '') + '"' + (gone ? ' title="' + _brEsc(_brT('brn_gap', { part: _brT('brn_p_' + id) })) + '"' : '') + '><i style="background:' + BRAIN_REG_COLOR[p.reg] + '"></i>' + _brEsc(_brT('brn_p_' + id)) + (gone ? ' · ' + _brEsc(_brT('brn_gap_tag')) : '') + '</span>'
      + (_brView === 1 ? '<span class="br-tag br-tag-code">' + _brEsc(p.code) + '</span>' : '')
      + (_brView === 2 ? '<span class="br-tag">' + _brEsc(_brT('brn_floor_' + p.floor)) + '</span>' : '')
      + (BR_LANE_GATES[id] && !BR_LANE_GATES[id]() ? '<span class="br-tag is-off">' + _brEsc(_brT('brn_lanes_off_tag')) + '</span>' : '');
  }).join('');
}
function brPaintSteps(){
  const b = _br; if (!b || !b.player.f) return;
  const f = b.player.f, pl = b.player;
  const cnt = document.getElementById('br-fl-count');
  if (cnt) cnt.textContent = pl.done ? _brT('brn_done') : _brT('brn_step_of', { i: pl.i + 1, n: f.steps.length });
  const ol = document.getElementById('br-steps'); if (!ol) return;
  /* A STEP MOVING ON MARKS ITS ROW, the list is not built again (the glitch
     audit's second walk, 24 Oct 2026: a playing flow rebuilt the whole list
     at every step). Built once per flow, view, language and map reading. */
  const key = [f.id, _brView, (typeof langId === 'function') ? langId() : '', ((_brMap && _brMap.flowGaps) || []).length].join('|');
  const rows = ol.querySelectorAll('button.br-st[data-br-step]');
  if (ol.dataset.brKey === key && rows.length === f.steps.length){
    rows.forEach((bt, i) => {
      bt.classList.toggle('is-done', !!(pl.done || i < pl.i));
      bt.classList.toggle('is-now', !pl.done && i === pl.i);
      if (i === pl.i && !pl.done) bt.setAttribute('aria-current', 'step'); else bt.removeAttribute('aria-current');
    });
    brLanesPaint();
    return;
  }
  ol.dataset.brKey = key;
  ol.innerHTML = f.steps.map((s, i) => {
    const cls = (pl.done || i < pl.i) ? ' is-done' : (i === pl.i ? ' is-now' : '');
    return '<li><button type="button" class="br-st' + cls + '" data-br-step="' + i + '"' + (i === pl.i && !pl.done ? ' aria-current="step"' : '') + '><span class="br-st-k">' + (i + 1) + '</span>'
      + '<span><span class="br-st-x">' + _brEsc(_brT('brn_step_' + f.id + '_' + (i + 1))) + '</span><span class="br-tags">' + brStepTags(s, f.id, i) + '</span></span></button>'
      + brStepProblems(s).map(pb => '<button type="button" class="br-st-pb" data-br-pb="' + pb.n + '" aria-label="' + _brEsc(_brT('brn_pb_head', { n: pb.n }) + ': ' + _brT('brn_pb_' + pb.n)) + '">! ' + _brEsc(_brT('brn_pb_' + pb.n)) + '</button>').join('') + '</li>';
  }).join('');
  brLanesPaint();
}
function brPaintCap(){
  const b = _br; if (!b || !b.player.f || brStackOn()) return;
  const f = b.player.f, pl = b.player, st = f.steps[Math.max(0, pl.i)], p = BRAIN_PARTS.find(x => x.id === st[0]);
  const dot = document.getElementById('br-cap-dot'); if (dot) dot.style.background = BRAIN_REG_COLOR[p ? p.reg : 'see'];
  const k = document.getElementById('br-cap-k');
  if (k) k.textContent = pl.done ? _brT('brn_cap_flow_done', { flow: _brT('brn_f_' + f.id) }) : _brT('brn_cap_step', { flow: _brT('brn_f_' + f.id), i: pl.i + 1, n: f.steps.length });
  const t = document.getElementById('br-cap-t'); if (t) t.textContent = pl.done ? _brT('brn_cap_done') : _brT('brn_step_' + f.id + '_' + (pl.i + 1));
}
/* ---------- THE LANES: the fourth view (Young picked "Swimlane" off the
   Brain Lanes proposal, 8 Oct 2026) ----------
   The playing flow drawn as a process map: one row per kind of person and one
   for HaTi (BRAIN_LANE_OF, the part's own fact), one column per step, the
   stage over each run of columns (BRAIN_FLOW_STAGES), and the same player as
   the other three views walking it. A box is the step; it sits in the lane of
   the step's first part. Three colours are READ, never typed in: a gate that
   an admin has switched off (the setting's own reader), a known problem
   (BRAIN_PROBLEMS; its red label opens its reason), and a part the code
   changed in the last BRAIN_NEW_DAYS (the server's own reading). SVG over the
   stage, so the canvas sleeps while it shows. */
const BRAIN_LANES_VIEW = 3;
const BR_VIEW_KEYS = BRAIN_VIEWS.concat('lanes', 'stack');
/* the lane names stand in their own column that never scrolls; the steps scroll beside it */
const BR_LN = { label: 140, top: 56, band: 26, laneMin: 88, boxH: 60, colMin: 150, foot: 78 };
/* the admin switches a step can stand behind: on = the gate is live */
const BR_LANE_GATES = {
  review: () => typeof reviewGateCfg === 'function' && !!(reviewGateCfg() || {}).on,
  desk: () => typeof deskEnforced === 'function' && !!deskEnforced(),
  suggest: () => typeof deskEnforced === 'function' && !!deskEnforced(),
  guestcode: () => typeof linkCodeCfg === 'function' && !!(linkCodeCfg() || {}).on
};
function brStepGatesOff(st){ return st.filter(id => BR_LANE_GATES[id] && !BR_LANE_GATES[id]()); }
function brStepProblems(st){ return BRAIN_PROBLEMS.filter(p => st.includes(p.part)); }
/* a part the code changed lately: found again, or wired anew, in a reading of the last week */
function brStepChanged(st){
  const builds = ((_brMap && _brMap.builds) || []).filter(u => u && u.at && (Date.now() - Date.parse(u.at)) < BRAIN_NEW_DAYS * 86400000);
  return builds.some(u => { const d = u.diff || {}; return (d.found || []).some(id => st.includes(id)) || (d.edgesAdded || []).some(([a, c]) => st.includes(a) || st.includes(c)); });
}
function brLaneSay(k){ return _brT('brn_lane_' + k); }
function brLaneWrap(s, max){
  const out = []; let cur = '';
  String(s).split(/\s+/).forEach(w => { if (cur && (cur + ' ' + w).length > max){ out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
  if (cur) out.push(cur);
  return out.length > 2 ? [out[0], out.slice(1).join(' ').slice(0, max - 1) + '…'] : out;
}
function brLanesHtml(f, W, H){
  const L = Object.assign({}, BR_LN, { label: 8 }), n = f.steps.length, stages = BRAIN_FLOW_STAGES[f.id] || [];
  const avail = W - BR_LN.label;
  const colW = Math.max(L.colMin, Math.floor((avail - 20) / n));
  const laneTop = L.top + L.band;
  L.laneH = Math.max(L.laneMin, Math.floor(((H || 0) - laneTop - L.foot) / BRAIN_LANES.length));
  const w = Math.max(avail, L.label + n * colW + 20), h = laneTop + BRAIN_LANES.length * L.laneH + L.foot;
  const col = BRAIN_REG_COLOR[brFlowTone(f)];
  const pos = f.steps.map((st, i) => { const lane = Math.max(0, BRAIN_LANES.indexOf(brainLaneOf(st[0]))); const x = L.label + i * colW + 12, y = laneTop + lane * L.laneH + (L.laneH - L.boxH) / 2; return { x, y, w: colW - 24, h: L.boxH, lane }; });
  let s = '<svg class="br-ln" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + _brEsc(_brT('brn_ov_lanes') + ' · ' + _brT('brn_f_' + f.id)) + '">'
    + '<defs><marker id="br-ln-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#4F8079"/></marker>'
    + '<marker id="br-ln-ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + col + '"/></marker>'
    + '<filter id="br-ln-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  BRAIN_LANES.forEach((k, li) => {
    const y = laneTop + li * L.laneH;
    s += '<rect x="0" y="' + (y + 2) + '" width="' + (w - 6) + '" height="' + (L.laneH - 4) + '" rx="8" fill="' + (li % 2 ? 'rgba(255,255,255,.018)' : 'rgba(255,255,255,.04)') + '" stroke="rgba(160,220,210,.10)"/>';
  });
  /* the stage over each run of columns */
  for (let i = 0; i < n;){
    let j = i; while (j + 1 < n && stages[j + 1] === stages[i]) j++;
    const x0 = L.label + i * colW, x1 = L.label + (j + 1) * colW;
    s += '<text x="' + ((x0 + x1) / 2) + '" y="' + (L.top + 16) + '" text-anchor="middle" class="br-ln-stage">' + _brEsc(_brT('brn_stage_' + (stages[i] || 'nego')).toUpperCase()) + '</text>';
    if (i) s += '<line x1="' + x0 + '" y1="' + (L.top + 4) + '" x2="' + x0 + '" y2="' + (h - L.foot + 4) + '" stroke="rgba(160,220,210,.16)" stroke-dasharray="2 4"/>';
    i = j + 1;
  }
  /* the hand-offs: an elbow from each step to the next */
  for (let i = 1; i < n; i++){
    const a = pos[i - 1], c = pos[i], sx = a.x + a.w, sy = a.y + a.h / 2, ex = c.x, ey = c.y + c.h / 2, mx = (sx + ex) / 2;
    const d = sy === ey ? 'M' + sx + ',' + sy + ' L' + ex + ',' + ey : 'M' + sx + ',' + sy + ' L' + mx + ',' + sy + ' L' + mx + ',' + ey + ' L' + ex + ',' + ey;
    s += '<path id="br-le-' + i + '" class="br-le" d="' + d + '" fill="none" stroke="#2F5A54" stroke-width="1.5" marker-end="url(#br-ln-ah)"/>';
  }
  f.steps.forEach((st, i) => {
    const p = pos[i], lane = BRAIN_LANES[p.lane], pbs = brStepProblems(st), off = brStepGatesOff(st), chg = brStepChanged(st);
    const kind = pbs.length ? 'pb' : off.length ? 'gate' : lane === 'hati' ? 'hati' : 'person';
    const title = brLaneWrap(_brT('brn_p_' + st[0]), Math.max(14, Math.floor(p.w / 7.4)));
    const sub = off.length ? _brT('brn_lanes_off') : st.length > 1 ? _brT('brn_lanes_more', { name: _brT('brn_p_' + st[1]), n: st.length - 1 }) : '';
    const ty = p.y + p.h / 2 - (title.length * 15 + (sub ? 13 : 0)) / 2 + 12;
    s += '<g class="br-lb is-' + kind + '" data-br-step="' + i + '" tabindex="0" role="button" aria-label="' + _brEsc((i + 1) + '. ' + _brT('brn_step_' + f.id + '_' + (i + 1))) + '">'
      + '<rect class="br-lb-r" x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" rx="6"/>'
      + '<text x="' + (p.x + 8) + '" y="' + (p.y + 13) + '" class="br-lb-n">' + (i + 1) + '</text>'
      + title.map((t, j) => '<text x="' + (p.x + p.w / 2) + '" y="' + (ty + j * 15) + '" text-anchor="middle" class="br-lb-t">' + _brEsc(t) + '</text>').join('')
      + (sub ? '<text x="' + (p.x + p.w / 2) + '" y="' + (ty + title.length * 15) + '" text-anchor="middle" class="br-lb-s">' + _brEsc(brLaneWrap(sub, Math.floor(p.w / 6.2))[0]) + '</text>' : '')
      + (chg ? '<circle cx="' + (p.x + p.w - 6) + '" cy="' + (p.y + 6) + '" r="4" fill="' + BRAIN_GOLD + '"><title>' + _brEsc(_brT('brn_lanes_new')) + '</title></circle>' : '')
      + '</g>';
    pbs.forEach((pb, k) => {
      const label = _brT('brn_pb_' + pb.n), lw = Math.min(p.w + 16, Math.round(label.length * 6.3 + 30)), cx = p.x + p.w / 2, y = p.y + p.h - 4 + k * 22;
      s += '<g class="br-lpb" data-br-pb="' + pb.n + '" tabindex="0" role="button" aria-label="' + _brEsc(_brT('brn_pb_head', { n: pb.n }) + ': ' + label) + '">'
        + '<rect x="' + (cx - lw / 2) + '" y="' + y + '" width="' + lw + '" height="19" rx="9.5"/>'
        + '<text x="' + cx + '" y="' + (y + 13.3) + '" text-anchor="middle">! ' + _brEsc(label) + '</text></g>';
    });
  });
  s += '<g id="br-ldot" style="pointer-events:none"><circle r="8" fill="' + col + '" filter="url(#br-ln-glow)"/><circle r="3" fill="#fff"/></g>';
  /* the names column, level with the lanes it names */
  const names = BRAIN_LANES.map((k, li) => '<div class="br-ln-lane" style="top:' + (laneTop + li * L.laneH + 2) + 'px;height:' + (L.laneH - 4) + 'px">' + _brEsc(brLaneSay(k)) + '</div>').join('');
  return { html: s + '</svg>', names, pos };
}
/* the sub-title says what the board draws: the same counts the boxes carry */
function brLanesSub(f){
  const s = document.getElementById('br-ov-s'); if (!s || !f) return;
  const pb = f.steps.reduce((k, st) => k + brStepProblems(st).length, 0), off = f.steps.filter(st => brStepGatesOff(st).length).length;
  s.textContent = _brT('brn_lanes_sub', { n: f.steps.length, p: pb, g: off });
}
function brLanesPaint(){
  const b = _br, host = document.getElementById('br-lanes');
  if (!b || !host || _brView !== BRAIN_LANES_VIEW || !b.player.f) return;
  const f = b.player.f, W = host.clientWidth || b.W || 900, H = host.clientHeight || b.H || 600, key = f.id + ':' + Math.round(W / 40) + ':' + Math.round(H / 40);
  if (host.dataset.key !== key){
    const r = brLanesHtml(f, W, H);
    host.innerHTML = '<div class="br-ln-names">' + r.names + '</div><div class="br-ln-scroll" id="br-ln-scroll">' + r.html + '</div>';
    host.dataset.key = key; b.lanePos = r.pos; b.laneAt = -1; brLanesSub(f);
  }
  const pl = b.player;
  /* the board follows the light: the step being played is brought into view once, when it starts */
  const sc = document.getElementById('br-ln-scroll'), q = b.lanePos[Math.max(0, pl.i)];
  if (sc && q && b.laneAt !== pl.i){
    b.laneAt = pl.i;
    if (q.x < sc.scrollLeft + 20 || q.x + q.w > sc.scrollLeft + sc.clientWidth - 20)
      sc.scrollTo({ left: Math.max(0, q.x - sc.clientWidth / 3), behavior: b.RM ? 'auto' : 'smooth' });
  }
  host.querySelectorAll('.br-lb').forEach(g => { const i = +g.getAttribute('data-br-step'); g.classList.toggle('is-now', !pl.done && i === pl.i); g.classList.toggle('is-done', pl.done || i < pl.i); });
  host.querySelectorAll('.br-le').forEach(p => { const i = +p.id.slice(6); const on = pl.done || i <= pl.i; p.setAttribute('stroke', on ? BRAIN_REG_COLOR[brFlowTone(f)] : '#2F5A54'); p.setAttribute('marker-end', on ? 'url(#br-ln-ah2)' : 'url(#br-ln-ah)'); p.setAttribute('stroke-opacity', on ? '.9' : '1'); });
  brLanesFrame();
}
/* the light travels the hand-off into the step being played, as the pulses do in the other views */
function brLanesFrame(){
  const b = _br, dot = document.getElementById('br-ldot'); if (!b || !dot || !b.lanePos) return;
  const pl = b.player, i = Math.max(0, pl.i);
  const at = q => [q.x, q.y + q.h / 2];
  let x, y;
  const path = i > 0 ? document.getElementById('br-le-' + i) : null;
  const u = (pl.done || b.RM) ? 1 : Math.min(1, pl.t / BRAIN_PULSE_S);
  if (path && u < 1 && path.getTotalLength){ const L = path.getTotalLength(), q = path.getPointAtLength(L * u); x = q.x; y = q.y; }
  else if (b.lanePos[i]) [x, y] = at(b.lanePos[i]);
  if (x != null) dot.setAttribute('transform', 'translate(' + x + ',' + y + ')');
}
/* a known problem's reason, beside the label that was pressed */
function brPbOpen(n, from){
  const pb = BRAIN_PROBLEMS.find(x => x.n === n); const box = document.getElementById('br-pbpop'); if (!pb || !box) return;
  const p = BRAIN_PARTS.find(x => x.id === pb.part);
  box.innerHTML = '<div class="br-pb-h"><span class="br-pb-k">' + _brEsc(_brT('brn_pb_head', { n })) + '</span><button type="button" class="br-pb-x" data-br-pbx="1" aria-label="' + _brEsc(_brT('brn_pb_close')) + '">' + (typeof icon === 'function' ? icon('x', 'w-3.5 h-3.5') : '×') + '</button></div>'
    + '<b>' + _brEsc(_brT('brn_pb_' + n)) + '</b>'
    + '<div class="br-pb-w">' + _brEsc((p ? _brT('brn_p_' + p.id) : '') + (p ? ' · ' + brLaneSay(brainLaneOf(p.id) || 'hati') : '')) + '</div>'
    + '<div class="br-pb-c">' + _brEsc(_brT('brn_pb_why')) + '</div><p>' + _brEsc(_brT('brn_pb_' + n + '_why')) + '</p>'
    + '<div class="br-pb-c">' + _brEsc(_brT('brn_pb_fix')) + '</div><p>' + _brEsc(_brT('brn_pb_' + n + '_fix')) + '</p>';
  box.hidden = false; box._from = from || null;
  const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2, width: 0 };
  const bw = box.offsetWidth, bh = box.offsetHeight;
  const left = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), innerWidth - bw - 12);
  let top = r.bottom + 8; if (top + bh > innerHeight - 12) top = Math.max(12, r.top - bh - 8);
  box.style.left = left + 'px'; box.style.top = top + 'px';
  const x = box.querySelector('[data-br-pbx]'); if (x) x.focus();
}
function brPbClose(back){
  const box = document.getElementById('br-pbpop'); if (!box || box.hidden) return false;
  box.hidden = true; if (back && box._from && box._from.focus) try { box._from.focus(); } catch (_){ globalThis.hatiQuiet?.('views/brain:brPbClose', _);}
  return true;
}
const BR_IC_PLAY = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 3v10l8-5z"/></svg>';
const BR_IC_PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3" height="10"/><rect x="9" y="3" width="3" height="10"/></svg>';
const BR_IC_TURN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><ellipse cx="8" cy="8" rx="6" ry="2.6"/><path d="M11.5 4.2l2 1.2-1.6 1.6"/></svg>';
function brPaintPlay(){ const b = _br, el = document.getElementById('br-play'); if (!b || !el) return;
  if (brStackOn()){ el.innerHTML = _brStk.playing ? BR_IC_PAUSE + _brEsc(_brT('brn_pause')) : BR_IC_PLAY + _brEsc(_brT('brn_play')); return; }
  el.innerHTML = b.player.playing ? BR_IC_PAUSE + _brEsc(_brT('brn_pause')) : BR_IC_PLAY + _brEsc(b.player.done ? _brT('brn_play_again') : _brT('brn_play')); }
function brPaintRot(){ const b = _br, el = document.getElementById('br-rot'); if (!b || !el) return; el.innerHTML = BR_IC_TURN + _brEsc(b.autoRot ? _brT('brn_turning') : _brT('brn_still')); el.setAttribute('aria-pressed', String(b.autoRot)); }
function brPaintSpeed(){ document.querySelectorAll('[data-br-speed]').forEach(x => x.setAttribute('aria-pressed', String(+x.getAttribute('data-br-speed') === (_br ? _br.speed : 1)))); }
function brPaintZoom(){ const el = document.getElementById('br-zfit'); if (el && _br) el.textContent = Math.round(_br.zoom * 100) + '%'; }
/* The updates list: what the code changed, newest first, read off the server. */
function brUpdatesHtml(){
  if (_brMapErr) return '<p class="br-upd-note">' + _brEsc(_brT('brn_upd_failed', { why: _brMapErr })) + '</p>';
  if (!_brMap) return '<p class="br-upd-note">' + _brEsc(_brT('brn_upd_loading')) + '</p>';
  const builds = _brMap.builds || [];
  if (!builds.length) return '<p class="br-upd-note">' + _brEsc(_brT('brn_upd_none')) + '</p>';
  return builds.map(u => {
    const d = u.diff || {}, born = (d.born || []).slice(0, 6);
    const more = ((d.born || []).length - born.length) + (d.bornMore || 0);
    return '<button class="br-upd" type="button" data-br-upd="' + _brEsc(u.key) + '" aria-pressed="false">'
      + '<span class="br-upd-1"><span>' + _brEsc(brUpdName(u)) + '</span><span>' + _brEsc(brDay(u.at)) + '</span></span>'
      + '<b>' + _brEsc(brUpdTitle(u)) + '</b><span class="br-upd-2">' + _brEsc(brUpdWhat(u)) + '</span>'
      + (born.length ? '<span class="br-tags">' + born.map(n => '<span class="br-tag is-new">+ ' + _brEsc(n.name) + '</span>').join('')
        + (more > 0 ? '<span class="br-tag">' + _brEsc(_brT('brn_upd_more', { n: more })) + '</span>' : '') + '</span>' : '')
      + '</button>';
  }).join('');
}
function brPaintUpdates(){
  const host = document.getElementById('br-upds'); if (host) host.innerHTML = brUpdatesHtml();
  const b = _br, n = b ? b.S.hubs.filter(h => h.pending && brIsNew(h)).length : 0;
  const chip = document.getElementById('br-chip-new');
  if (chip){ chip.hidden = !n; const t = chip.querySelector('span'); if (t) t.textContent = _brTn('brn_new_week', n, { n }); }
  const s = document.getElementById('br-ov-s');
  if (s && b){
    const top = _brMap && _brMap.builds && _brMap.builds[0];
    if (_brView === BRAIN_LANES_VIEW) brLanesSub(b.player.f);
    else if (brStackOn()) brStackPaint();
    else s.textContent = top ? _brT('brn_counts_read', { n: b.S.P.length.toLocaleString(), p: b.S.hubs.length, build: brUpdName(top) }) : _brT('brn_counts', { n: b.S.P.length.toLocaleString(), p: b.S.hubs.length });
  }
}
/* Ask the server what the code says. Once per sitting; the new parts join the
   brain by rebuilding its positions, and the reader keeps the view, the flow
   and the camera. */
async function brLoadMap(){
  if (_brMap || typeof api !== 'function') return;
  try {
    const m = await api('brain', 'GET', undefined, { quiet: true });
    _brMap = m || { parts: {}, edges: [], builds: [] }; _brMapErr = '';
  } catch (e){ _brMapErr = (e && e.message) || String(e); }
  const b = _br; if (!b) return;
  if (_brMap){
    const keep = b.player.f ? { f: b.player.f, i: b.player.i } : null;
    b.S = brBuild(brPendingParts(_brMap));
    b.pulses = []; b.PX = [];
    if (keep){ const f = keep.f; b.reached.clear(); b.traces = []; for (let i = 0; i <= keep.i; i++) f.steps[i].forEach(id => b.reached.set(id, i + 1)); for (let i = 1; i <= keep.i; i++) brPairs(f.steps[i - 1], f.steps[i]).forEach(([a, c]) => { if (a !== c) b.traces.push({ a, b: c }); }); if (b.player.playing) f.steps[keep.i].forEach(id => { const h = b.S.byId[id]; if (h) h.hold = 1; }); }
  }
  brPaintUpdates(); brPaintSteps();
}

/* ---------- THE STACK: the fifth view (owner-approved 10 Oct 2026, the
   "Journey" design, its trips in the right-hand panel: "you should probably
   have the navigation of you ask copilot and the rest sitting on the right of
   the dashboard to make it align") ----------
   What HaTi is built from, told as four trips a parcel takes through it. The
   stage draws one trip in SVG over the canvas (which sleeps, as on Lanes); the
   panel swaps its Process flows for the trips, the open stop, the stack at a
   glance and the words. EVERY COUNT IS READ: GET /api/brain answers `stack`
   (tables, routes, tests, lines, Node, the host) once per boot, and a fact
   this server cannot read says "not found on this server" — never a guess.
   The words are brn_stk_* in both books; [[id|word]] is a glossary word. The
   page's own Play, Replay and speed drive the parcel; ← → move one stop. */
const BRAIN_STACK_VIEW = 4;
const BR_STACK_HOLD_MS = 6000;     // a stop holds this long (× speed) before the parcel moves on
const BR_STACK_GLANCE = { lang: 'see', screens: 'see', server: 'read', db: 'sign', host: 'out', ai: 'ai', mail: 'in', code: 'wall' };
/* [x, y, area colour, the code in the ring, how many "tell me more" rows] — the words are brn_stk_<trip>_<n>_* */
const BR_STACK_TRIPS = [
  { id: 'ask', path: 'M60 125 C 140 125,150 65,230 65 S 330 125,400 125 S 480 185,560 185 S 650 125,700 125 S 780 65,840 65',
    stops: [[60, 125, 'see', 'JS', 5], [230, 65, 'out', 'TLS', 4], [400, 125, 'read', 'N', 5], [560, 185, 'sign', 'DB', 5], [700, 125, 'ai', 'AI', 4], [840, 65, 'time', '↩', 2]] },
  { id: 'sign', path: 'M60 65 C 140 65,150 125,230 125 S 330 185,400 185 S 480 125,560 125 S 650 65,700 65 S 780 125,840 125',
    stops: [[60, 65, 'see', 'JS', 1], [230, 125, 'read', 'N', 2], [400, 185, 'sign', 'DB', 2], [560, 125, 'in', '@', 2], [700, 65, 'nego', '↗', 2], [840, 125, 'time', '#', 2]] },
  { id: 'night', path: 'M60 125 C 140 125,150 65,230 65 S 330 65,400 125 S 480 185,560 185 S 650 185,700 125 S 780 65,840 65',
    stops: [[60, 125, 'read', '⏲', 1], [230, 65, 'ai', 'AI', 2], [400, 125, 'sign', 'DB', 1], [560, 185, 'in', '⚑', 1], [700, 125, 'time', '▤', 1], [840, 65, 'in', '@', 1]] },
  { id: 'ship', path: 'M60 185 C 140 185,150 125,230 125 S 330 65,400 65 S 480 125,560 125 S 650 185,700 185 S 780 125,840 125',
    stops: [[60, 185, 'see', '✎', 1], [230, 125, 'wall', 'GH', 1], [400, 65, 'nego', 'CI', 3], [560, 125, 'out', 'R', 2], [700, 185, 'read', '♥', 1], [840, 125, 'sign', 'DB', 1]] }
];
const BR_STACK_WORDS = ['stack', 'frontend', 'backend', 'server', 'javascript', 'nodejs', 'express', 'route', 'api', 'database', 'sqlite', 'table', 'https', 'cookie',
  'hosting', 'render', 'disk', 'aimaker', 'apikey', 'streaming', 'resend', 'token', 'hash', 'github', 'ci', 'deploy', 'framework', 'spa'];
/* the trip and the stop, per sitting; a refresh on Stack puts them back (brPlace) */
const _brStk = { trip: 0, cur: 0, pos: 0, hold: 0, playing: true, stopAt: [], L: 0 };
/* the drawing's own room: rings sit at y 90…402, their labels to 469, the
   left and right names spill ±60 past the rings — nothing at the edge is cut */
const BR_STACK_BOX = '-70 0 1040 600';
const brStackY = y => 90 + (y - 65) * 2.6;
const brStackPath = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => x + ' ' + Math.round(brStackY(+y)));
const brStackOn = () => _brView === BRAIN_STACK_VIEW;
/* THE FACTS, as the words need them: each READ from GET /api/brain → stack,
   said "not found on this server" when this host cannot read it, and "reading
   the code…" until the answer is in. Nothing here is typed in. */
function brStackVars(){
  const st = _brMap && _brMap.stack, lc = typeof langLocale === 'function' ? langLocale() : undefined;
  const wait = _brT('brn_stk_loading'), miss = _brT('brn_stk_missing');
  const nf = v => (v == null || v === '' || (typeof v === 'number' && !isFinite(v))) ? (st || _brMap ? miss : wait) : (typeof v === 'number' ? v.toLocaleString(lc) : String(v));
  const cap = v => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1) : null);
  const list = a => { const x = (a || []).filter(Boolean); return x.length ? (x.length === 1 ? x[0] : x.slice(0, -1).join(', ') + _brT('brn_stk_and') + x[x.length - 1]) : null; };
  const major = v => { const m = String(v || '').match(/(\d+)/); return m ? m[1] : null; };
  const host = st && st.host, deps = st && st.deps, lang = typeof langId === 'function' ? langId() : 'en';
  const fams = st && Array.isArray(st.models) ? [...new Set(st.models.map(k => cap((String(k).match(/^claude-([a-z]+)/) || [])[1])).filter(Boolean))] : null;
  return {
    tables: nf(st && st.tables), routes: nf(st && st.routes), lines: nf(st && st.lines), serverMB: nf(st && st.serverMB),
    testsNode: nf(st && st.tests && st.tests.node), testsBrowser: nf(st && st.tests && st.tests.browser),
    node: nf(st && st.node && major(st.node.running)), express: nf(deps && major(deps.express)),
    deps: nf(deps && list(Object.keys(deps).map(cap))),
    plan: nf(host && cap(host.plan)), diskGB: nf(host && host.diskGB), mount: nf(host && host.mount), health: nf(host && host.health),
    models: nf(fams && list(fams)),
    languages: nf(st && Array.isArray(st.languages) && list(st.languages.map(l => (lang === 'en' ? l.en : l.own)))),
    aiKey: st && st.keys ? _brT(st.keys.ai ? 'brn_stk_set' : 'brn_stk_unset') : nf(null),
    mailKey: st && st.keys ? _brT(st.keys.mail ? 'brn_stk_set' : 'brn_stk_unset') : nf(null)
  };
}
/* a sentence from the book with its facts in, made safe, its glossary words
   drawn as focusable terms that explain themselves */
function brStackText(key, V){
  return _brEsc(_brT(key, V || brStackVars())).replace(/\[\[([a-z]+)(?:\|([^\]]+))?\]\]/g, (_, id, shown) =>
    '<span class="br-stk-term" tabindex="0" data-br-term="' + id + '">' + (shown || _brEsc(_brT('brn_stk_w_' + id))) + '</span>');
}
const brStackKey = (t, i, f) => 'brn_stk_' + t.id + '_' + (i + 1) + '_' + f;
function brStackPaint(){
  const host = document.getElementById('br-stack'); if (!host || !brStackOn()) return;
  const t = BR_STACK_TRIPS[_brStk.trip], d = brStackPath(t.path), V = brStackVars();
  host.innerHTML = '<svg class="br-sk" viewBox="' + BR_STACK_BOX + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + _brEsc(_brT('brn_stk_aria')) + '">'
    + '<path class="br-sk-wire" id="br-sk-wire" d="' + d + '"/><path class="br-sk-flow" d="' + d + '"/>'
    + t.stops.map(([x, y0, r, ic], i) => { const y = brStackY(y0), c = BRAIN_REG_COLOR[r];
      return '<g class="br-sk-n" id="br-sk-n' + i + '" data-br-stk-stop="' + i + '" tabindex="0" role="button" style="--c:' + c + '" aria-label="' + _brEsc(_brT('brn_stk_cap', { i: i + 1, n: t.stops.length, stop: _brT(brStackKey(t, i, 'n'), V) })) + '">'
        + '<circle class="br-sk-halo" cx="' + x + '" cy="' + y + '" r="30"/><circle class="br-sk-ring" cx="' + x + '" cy="' + y + '" r="30" stroke="' + c + '"/>'
        + '<text class="br-sk-ic" x="' + x + '" y="' + (y + 4) + '" text-anchor="middle">' + _brEsc(ic) + '</text>'
        + '<text class="br-sk-t1" x="' + x + '" y="' + (y + 52) + '" text-anchor="middle">' + _brEsc(_brT(brStackKey(t, i, 'n'), V)) + '</text>'
        + '<text class="br-sk-t2" x="' + x + '" y="' + (y + 67) + '" text-anchor="middle">' + _brEsc(_brT(brStackKey(t, i, 's'), V)) + '</text></g>'; }).join('')
    + '<g id="br-sk-parcel"><rect x="-11" y="-8" width="22" height="16" rx="3" fill="' + BRAIN_GOLD + '" style="filter:drop-shadow(0 0 7px ' + BRAIN_GOLD + ')"/><path d="M-11 -7 L0 1 L11 -7" fill="none" stroke="#021011" stroke-width="1.5"/></g></svg>';
  const wire = document.getElementById('br-sk-wire');
  _brStk.L = wire && wire.getTotalLength ? wire.getTotalLength() : 0;
  _brStk.stopAt = t.stops.map(([x, y0]) => { const y = brStackY(y0); let best = 0, bd = 1e9;
    if (wire && wire.getPointAtLength) for (let k = 0; k <= _brStk.L; k += 2){ const p = wire.getPointAtLength(k), dd = Math.hypot(p.x - x, p.y - y); if (dd < bd){ bd = dd; best = k; } }
    return best; });
  if ((_br && _br.RM) || _brStk.jump){ _brStk.pos = _brStk.stopAt[_brStk.cur] || 0; _brStk.jump = false; }
  _brStk.pos = Math.min(_brStk.pos, _brStk.stopAt[_brStk.cur] || 0);
  brStackFrame(0);
  const ov = document.getElementById('br-ov-t'); if (ov) ov.textContent = _brT('brn_stk_title', { trip: _brT('brn_stk_' + t.id) });
  const s = document.getElementById('br-ov-s'); if (s) s.textContent = t.stops.map((_, i) => _brT(brStackKey(t, i, 'n'), V)).join(' → ');
  brStackPaintPanel(); brStackPaintStop();
}
function brStackPanelHtml(){
  const V = brStackVars();
  const trips = BR_STACK_TRIPS.map((t, i) => '<button class="br-flow" type="button" data-br-stk-trip="' + i + '" aria-pressed="' + (i === _brStk.trip) + '"><i style="background:' + BRAIN_REG_COLOR[t.stops[0][2]] + '"></i>'
    + '<span><b>' + _brEsc(_brT('brn_stk_' + t.id)) + '</b><small>' + _brEsc(_brT('brn_stk_' + t.id + '_sub')) + '</small></span>'
    + '<span class="br-flow-n">' + _brEsc(_brT('brn_stk_stops_n', { n: t.stops.length })) + '</span></button>').join('');
  const t = BR_STACK_TRIPS[_brStk.trip];
  const glance = Object.keys(BR_STACK_GLANCE).map(k => '<div><i style="background:' + BRAIN_REG_COLOR[BR_STACK_GLANCE[k]] + '"></i><span>' + _brEsc(_brT('brn_stk_gl_' + k + '_l')) + '</span><span><b>'
    + _brEsc(_brT('brn_stk_gl_' + k + '_v', V)) + '</b> · ' + _brEsc(_brT('brn_stk_gl_' + k + '_d', V)) + '</span></div>').join('');
  const words = BR_STACK_WORDS.map(w => '<div><dt>' + _brEsc(_brT('brn_stk_w_' + w)) + '</dt><dd>' + _brEsc(_brT('brn_stk_wd_' + w)) + '</dd></div>').join('');
  return '<div class="br-psec"><div class="br-ph"><h3>' + _brEsc(_brT('brn_stk_trips')) + '</h3><span>' + _brEsc(_brT('brn_stk_trips_n', { n: BR_STACK_TRIPS.length })) + '</span></div><div class="br-flows">' + trips + '</div></div>'
    + '<div class="br-psec"><div class="br-fh"><h2>' + _brEsc(_brT('brn_stk_' + t.id)) + '</h2><span>' + _brEsc(_brT('brn_stk_stops_n', { n: t.stops.length })) + '</span></div>'
    + '<p class="br-flead">' + _brEsc(_brT('brn_stk_lead', { sub: _brT('brn_stk_' + t.id + '_sub') })) + '</p><ol class="br-steps" id="br-stk-steps"></ol></div>'
    + '<div class="br-psec"><div class="br-ph"><h3>' + _brEsc(_brT('brn_stk_glance')) + '</h3><span>' + _brEsc(_brT('brn_stk_glance_sub')) + '</span></div><div class="br-stk-gl">' + glance + '</div></div>'
    + '<div class="br-psec"><div class="br-ph"><h3>' + _brEsc(_brT('brn_stk_words')) + '</h3><span>' + _brEsc(_brT('brn_stk_words_n', { n: BR_STACK_WORDS.length })) + '</span></div><dl class="br-stk-words">' + words + '</dl>'
    + '<p class="br-pfoot">' + _brEsc(_brT('brn_stk_words_foot')) + '</p></div>';
}
function brStackPaintPanel(){ const p = document.getElementById('br-stk-panel'); if (p) p.innerHTML = brStackPanelHtml(); }
/* the stop changed: the open row, the caption and the rings — never the whole
   panel, so the reader's scroll stays where it is */
function brStackPaintStop(){
  const t = BR_STACK_TRIPS[_brStk.trip], cur = _brStk.cur, V = brStackVars();
  const ol = document.getElementById('br-stk-steps');
  if (ol) ol.innerHTML = t.stops.map((s, i) => {
    const cls = i === cur ? ' is-now' : (i < cur ? ' is-done' : '');
    let row = '<li><button type="button" class="br-st' + cls + '" data-br-stk-stop="' + i + '"' + (i === cur ? ' aria-current="step"' : '') + '><span class="br-st-k">' + (i + 1) + '</span>'
      + '<span><span class="br-st-x">' + _brEsc(_brT(brStackKey(t, i, 't'), V)) + '</span><small class="br-stk-sub">' + _brEsc(_brT(brStackKey(t, i, 'n'), V)) + ' · ' + _brEsc(_brT(brStackKey(t, i, 's'), V)) + '</small></span></button>';
    if (i === cur){
      const facts = Array.from({ length: s[4] }, (_, k) => '<li><span>' + _brEsc(_brT(brStackKey(t, i, 'f' + (k + 1) + 'l'), V)) + '</span><span>' + brStackText(brStackKey(t, i, 'f' + (k + 1)), V) + '</span></li>').join('');
      row += '<div class="br-stk-open"><p>' + brStackText(brStackKey(t, i, 'p'), V) + '</p>'
        + '<p class="br-stk-like"><b>' + _brEsc(_brT('brn_stk_like')) + '</b> ' + _brEsc(_brT(brStackKey(t, i, 'like'), V)) + '</p>'
        + '<details class="br-stk-more" id="br-stk-more"><summary>' + _brEsc(_brT('brn_stk_more')) + '</summary><ul class="br-stk-facts">' + facts + '</ul></details>'
        + '<div class="br-stk-say"><b>' + _brEsc(_brT('brn_stk_say')) + '</b>' + _brEsc(_brT(brStackKey(t, i, 'say'), V)) + '</div></div>';
    }
    return row + '</li>';
  }).join('');
  const more = document.getElementById('br-stk-more');
  if (more) more.addEventListener('toggle', () => { if (more.open && _brStk.playing){ _brStk.playing = false; brPaintPlay(); } });
  const s = t.stops[cur], dot = document.getElementById('br-cap-dot'); if (dot) dot.style.background = BRAIN_REG_COLOR[s[2]];
  const k = document.getElementById('br-cap-k'); if (k) k.textContent = _brT('brn_stk_cap', { i: cur + 1, n: t.stops.length, stop: _brT(brStackKey(t, cur, 'n'), V) });
  const c = document.getElementById('br-cap-t'); if (c) c.textContent = _brT(brStackKey(t, cur, 'like'), V);
  t.stops.forEach((_, i) => { const n = document.getElementById('br-sk-n' + i); if (n){ n.classList.toggle('is-lit', i <= cur); n.classList.toggle('is-here', i === cur); } });
}
function brStackGo(i, byHand){
  const n = BR_STACK_TRIPS[_brStk.trip].stops.length;
  if (i >= n && !byHand){ i = 0; _brStk.pos = 0; }
  _brStk.cur = ((i % n) + n) % n; _brStk.hold = 0;
  if (byHand || (_br && _br.RM) || _brStk.cur === 0) _brStk.pos = _brStk.stopAt[_brStk.cur] || 0;
  brStackPaintStop(); brStackFrame(0);
  if (byHand && typeof placeSave === 'function') placeSave();
}
function brStackPickTrip(i){
  if (!BR_STACK_TRIPS[i]) return;
  _brStk.trip = i; _brStk.cur = 0; _brStk.pos = 0; _brStk.hold = 0;
  brStackPaint();
  if (typeof placeSave === 'function') placeSave();
}
function brStackReplay(){ _brStk.cur = 0; _brStk.pos = 0; _brStk.hold = 0; _brStk.playing = true; brStackPaintStop(); brPaintPlay(); }
/* the parcel: it travels to the stop, holds there BR_STACK_HOLD_MS (× speed),
   then moves on; reduced motion lands it on the stop and never plays by itself */
function brStackFrame(dt){
  const parcel = document.getElementById('br-sk-parcel'), wire = document.getElementById('br-sk-wire');
  if (!parcel || !wire || !wire.getPointAtLength) return;
  const ms = dt * 1000 * ((_br && _br.speed) || 1), target = _brStk.stopAt[_brStk.cur] || 0;
  if (_brStk.pos < target) _brStk.pos = Math.min(target, _brStk.pos + ms * .35);
  else if (_brStk.playing && dt > 0){ _brStk.hold += ms; if (_brStk.hold > BR_STACK_HOLD_MS) brStackGo(_brStk.cur + 1); }
  const p = wire.getPointAtLength(_brStk.pos); parcel.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
}
/* a glossary word explains itself on hover and on keyboard focus, in the Brain's own tip */
function brStackTip(el){
  const tip = document.getElementById('br-stk-tip'); if (!tip) return;
  if (!el){ tip.hidden = true; return; }
  tip.textContent = _brT('brn_stk_wd_' + el.getAttribute('data-br-term')); tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(innerWidth - tw - 8, r.left)) + 'px'; tip.style.top = (r.bottom + 6) + 'px';
}
/* A REFRESH ON STACK COMES BACK TO STACK, on the same trip and stop (the
   owner's rule, PLACE_PARTS.brain). The other four views keep what they did. */
function brPlace(){ return brStackOn() ? { view: 'stack', trip: _brStk.trip, stop: _brStk.cur } : null; }
function brPlacePut(p){
  if (!p || p.view !== 'stack') return;
  _brView = BRAIN_STACK_VIEW;
  _brStk.trip = BR_STACK_TRIPS[p.trip] ? +p.trip : 0;
  const n = BR_STACK_TRIPS[_brStk.trip].stops.length;
  _brStk.cur = Math.max(0, Math.min(n - 1, +p.stop || 0)); _brStk.hold = 0; _brStk.jump = true;
}

/* ---------- the stylesheet, once, in the product's own tokens ---------- */
function brEnsureCss(){
  if (document.getElementById('brain-css')) return;
  const css = [
    /* THE WHOLE SCREEN (Young, 27 Sep 2026): the page is exactly --view-h tall — the shell's own measured room below the bar (js/app.js, VIEW_OWNS_HEIGHT) — and the stage takes whatever the card has left, so nothing is left over at the bottom and nothing scrolls. */
    '.br-root{display:grid;grid-template-columns:minmax(0,1fr) 360px;grid-template-rows:minmax(0,1fr);gap:12px;align-items:stretch;height:var(--view-h);box-sizing:border-box;padding:12px var(--page-pad-x,16px);min-height:0}',
    /* the Brain's dark stage keeps its own corners as designed (owner, 20 Oct 2026); Chambers' hairline corners stop at its edge */
    '.br-stagecard{--radius:4px;--radius-sm:4px;--radius-md:6px;--radius-lg:8px;background:#04191A;border-radius:var(--radius-lg,8px);overflow:hidden;border:1px solid #0E2C29;display:flex;flex-direction:column;min-width:0;min-height:0}',
    '.br-stage{position:relative;flex:1 1 auto;min-height:0;background:radial-gradient(ellipse at 52% 44%,#0B312C 0%,#05201D 45%,#021011 100%)}',
    '.br-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.br-stage canvas.is-drag{cursor:grabbing}',
    '.br-ov-tl{position:absolute;left:16px;top:14px;pointer-events:none;display:flex;flex-direction:column;gap:2px;max-width:70%}',
    '.br-ov-tl .t{color:#E4ECEA;font-weight:600;font-size:15px}',
    '.br-ov-tl .s{color:#8FB3AC;font-size:12px;font-family:var(--font-mono)}',
    '.br-ov-tr{position:absolute;right:14px;top:12px}',
    '.br-chip{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:26px;padding:0 10px;border-radius:999px;border:1px solid rgba(242,178,76,.45);background:rgba(242,178,76,.10);color:#F6D08E;font-size:12px;font-weight:500}',
    '.br-chip[hidden]{display:none}',
    '.br-chip:hover{background:rgba(242,178,76,.18)}',
    '.br-chip:focus-visible{outline:2px solid #F2B24C;outline-offset:2px}',
    '.br-chip i{width:7px;height:7px;border-radius:50%;background:#F2B24C;box-shadow:0 0 0 3px rgba(242,178,76,.25)}',
    '.br-cap{position:absolute;left:12px;right:12px;bottom:10px;pointer-events:none;display:flex}',
    '.br-cap-in{background:rgba(3,20,19,.78);border:1px solid rgba(140,210,198,.18);border-radius:var(--radius-lg,8px);padding:7px 11px;max-width:435px;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
    '.br-cap-k{font-size:10px;color:#8FB3AC;font-weight:600;display:flex;gap:8px;align-items:center}',
    '.br-cap-k i{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none}',
    '.br-cap-t{color:#EAF2F0;font-size:12px;line-height:1.4;margin-top:2px}',
    '.br-tip{position:absolute;pointer-events:none;background:#062422;border:1px solid rgba(160,220,210,.28);border-radius:var(--radius-lg,8px);padding:9px 11px;color:#E4ECEA;font-size:12.5px;max-width:280px;box-shadow:0 8px 24px rgba(0,0,0,.35);z-index:3}',
    '.br-tip b{font-size:13px;font-weight:600;display:block}',
    '.br-tip code{font-family:var(--font-mono);font-size:11.5px;color:#9FD9CC}',
    '.br-tip .br-tip-d{margin-top:5px;color:#B8CCC8}',
    '.br-tip .br-tip-r{font-size:11px;color:#8FB3AC;margin-top:4px}',
    '.br-tip .br-tip-f{font-size:11px;color:#8FB3AC;font-family:var(--font-mono);margin-top:3px}',
    '.br-tip .br-tip-n{display:inline-block;margin-top:5px;font-size:11px;color:#F6D08E}',
    '.br-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;background:#031514;border-top:1px solid #0E2C29}',
    '.br-btn{all:unset;box-sizing:border-box;cursor:pointer;height:28px;padding:0 10px;border-radius:var(--radius,4px);border:1px solid rgba(160,220,210,.22);color:#DDEAE7;font-size:13px;font-weight:500;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
    '.br-btn:hover{background:rgba(160,220,210,.08)}',
    '.br-btn:focus-visible{outline:2px solid #7FD3C6;outline-offset:2px}',
    '.br-btn svg{width:14px;height:14px}',
    '.br-seg{display:inline-flex;border:1px solid rgba(160,220,210,.22);border-radius:var(--radius,4px);overflow:hidden;height:28px}',
    '.br-seg button{all:unset;box-sizing:border-box;cursor:pointer;padding:0 10px;font-size:13px;color:#BFD3CF;display:flex;align-items:center;gap:6px;font-weight:500;height:100%;white-space:nowrap}',
    '.br-seg.is-mono button{font-family:var(--font-mono);font-size:12.5px;padding:0 9px;font-weight:400}',
    '.br-seg button+button{border-left:1px solid rgba(160,220,210,.22)}',
    '.br-seg button[aria-pressed="true"]{background:#1E7A70;color:#fff}',
    '.br-seg button:focus-visible{outline:2px solid #7FD3C6;outline-offset:-2px}',
    '.br-seg kbd{font-family:var(--font-mono);font-size:10.5px;opacity:.6}',
    '.br-bar .sp{flex:1}',
    '.br-bar .hint{color:#7FA59E;font-size:12px}',
    '.br-panel{background:var(--color-surface);border:1px solid var(--rule);border-radius:var(--radius-lg,8px);display:flex;flex-direction:column;height:0;min-height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--rule-strong) transparent;min-width:0}',
    '.br-psec{padding:14px 16px}',
    '.br-psec+.br-psec{border-top:1px solid var(--rule)}',
    '.br-ph{position:sticky;top:0;z-index:1;background:var(--color-surface);margin:-14px -16px 8px;padding:12px 16px 8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.br-ph h3{margin:0;font-size:11px;color:var(--color-quiet);font-weight:600}',
    '.br-ph span{font-size:11px;color:var(--color-quiet)}',
    '.br-flows{display:flex;flex-direction:column;gap:4px}',
    '.br-flow{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;border-radius:var(--radius,4px);border:1px solid transparent}',
    '.br-flow:hover{background:var(--color-bg)}',
    '.br-flow:focus-visible{outline:2px solid var(--accent-fill);outline-offset:1px}',
    '.br-flow i{width:10px;height:10px;border-radius:50%}',
    '.br-flow b{font-weight:600;font-size:13.5px;display:block;color:var(--color-text)}',
    '.br-flow small{color:var(--color-neutral-600);font-size:12px}',
    '.br-flow-n{font-family:var(--font-mono);font-size:11px;color:var(--color-quiet);white-space:nowrap}',
    '.br-flow[aria-pressed="true"]{background:color-mix(in srgb,var(--accent-fill) 10%,var(--color-surface));border-color:color-mix(in srgb,var(--accent-fill) 35%,transparent)}',
    '.br-fh{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.br-fh h2{margin:0;font-size:16px;font-weight:600;color:var(--color-text)}',
    '.br-fh span{font-family:var(--font-mono);font-size:12px;color:var(--color-neutral-500);white-space:nowrap}',
    '.br-flead{color:var(--color-neutral-600);margin:4px 0 10px;font-size:13px}',
    'ol.br-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}',
    '.br-st{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:22px minmax(0,1fr);gap:8px;padding:7px 8px;border-radius:var(--radius,4px);width:100%}',
    '.br-st:hover{background:var(--color-bg)}',
    '.br-st:focus-visible{outline:2px solid var(--accent-fill);outline-offset:1px}',
    '.br-st-k{width:22px;height:22px;border-radius:50%;border:1px solid var(--rule-strong);display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:11px;color:var(--color-quiet);box-sizing:border-box}',
    '.br-st-x{font-size:13px;color:var(--color-text)}',
    '.br-st.is-done .br-st-x{color:var(--color-neutral-600)}',
    '.br-st.is-done .br-st-k{background:var(--color-bg);border-color:var(--rule)}',
    '.br-st.is-now{background:color-mix(in srgb,var(--accent-fill) 10%,var(--color-surface))}',
    '.br-st.is-now .br-st-k{background:var(--accent-fill);border-color:var(--accent-fill);color:#fff}',
    '.br-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}',
    '.br-tag{font-size:11px;border-radius:var(--radius,4px);padding:0 6px;line-height:18px;background:var(--color-bg);color:var(--color-quiet);border:1px solid var(--rule);white-space:nowrap}',
    '.br-tag i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px;vertical-align:1px;box-shadow:0 0 0 1px color-mix(in srgb,var(--color-text) 22%,transparent)}',
    '.br-tag-code{font-family:var(--font-mono);font-size:10.5px}',
    '.br-tag.is-new{border-color:var(--st-amber-line);color:var(--st-amber-fg);background:var(--st-amber-bg);font-family:var(--font-mono);font-size:10.5px}',
    '.br-tag.is-gone{border-color:var(--st-ruby-line);color:var(--st-ruby-fg);background:var(--st-ruby-bg)}',
    '.br-upds{display:flex;flex-direction:column;gap:6px}',
    '.br-upd{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:3px;padding:9px 10px;border-radius:var(--radius,4px);border:1px solid var(--rule)}',
    '.br-upd:hover{border-color:var(--rule-strong)}',
    '.br-upd:focus-visible{outline:2px solid var(--accent-fill);outline-offset:1px}',
    '.br-upd[aria-pressed="true"]{border-color:var(--st-amber-line);background:var(--st-amber-bg)}',
    '.br-upd-1{display:flex;justify-content:space-between;gap:8px;font-family:var(--font-mono);font-size:11px;color:var(--color-quiet)}',
    '.br-upd b{font-size:13.5px;font-weight:600;color:var(--color-text)}',
    '.br-upd-2{font-size:12px;color:var(--color-neutral-600)}',
    '.br-upd-note,.br-pfoot{font-size:12px;color:var(--color-neutral-500);margin:8px 0 0}',
    /* THE LANES (8 Oct 2026): drawn over the stage; the canvas and its turn and zoom step aside */
    '.br-lanes{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at 40% 30%,#0B312C 0%,#05201D 50%,#021011 100%)}',
    '.br-lanes[hidden]{display:none}',
    '.br-root.is-lanes .br-stage canvas,.br-root.is-lanes #br-rot,.br-root.is-lanes .br-zoom,.br-root.is-lanes .br-tip{display:none}',
    '.br-ln{display:block;font-family:Geist,"IBM Plex Sans",system-ui,sans-serif}',
    '.br-ln-names{position:absolute;left:0;top:0;bottom:0;width:' + BR_LN.label + 'px;pointer-events:none;z-index:1}',
    '.br-ln-names .br-ln-lane{position:absolute;left:8px;right:0;display:flex;align-items:center;justify-content:flex-end;text-align:right;color:#CFE1DD;font-size:12.5px;font-weight:500;line-height:1.3;border-radius:8px 0 0 8px;background:rgba(255,255,255,.03);padding:0 12px 0 6px}',
    '.br-ln-scroll{position:absolute;left:' + BR_LN.label + 'px;right:0;top:0;bottom:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:rgba(160,220,210,.25) transparent}',
    '.br-ln-stage{fill:#8FB3AC;font-size:10.5px;letter-spacing:.1em}',
    '.br-lb{cursor:pointer;outline:none}',
    '.br-lb .br-lb-r{fill:rgba(255,255,255,.05);stroke:#3B5F5A;stroke-width:1.3;transition:stroke var(--dur-2),opacity var(--dur-2)}',
    '.br-lb.is-hati .br-lb-r{fill:#0C3A34;stroke:#2BA897}',
    '.br-lb.is-gate .br-lb-r{fill:rgba(232,163,23,.12);stroke:#E8A317;stroke-dasharray:5 3}',
    '.br-lb.is-pb .br-lb-r{fill:rgba(217,69,59,.16);stroke:#D9453B}',
    '.br-lb-t{fill:#EAF2F0;font-size:12.5px;font-weight:600}',
    '.br-lb-s{fill:#9FC2BB;font-size:11px}',
    '.br-lb.is-gate .br-lb-s{fill:#EBAD46}',
    '.br-lb-n{fill:#7FA59E;font-size:10.5px;font-family:"Geist Mono",ui-monospace,monospace}',
    '.br-lb:not(.is-now):not(.is-done){opacity:.62}',
    '.br-lb.is-now .br-lb-r{stroke:#F2F7F6;stroke-width:2.4;filter:drop-shadow(0 0 8px rgba(127,211,198,.55))}',
    '.br-lb:hover .br-lb-r,.br-lb:focus-visible .br-lb-r{stroke:#F2F7F6}',
    '.br-lpb{cursor:pointer;outline:none}',
    '.br-lpb rect{fill:#D9453B;stroke:#021011;stroke-width:2}',
    '.br-lpb text{fill:#fff;font-size:11px;font-weight:600}',
    '.br-lpb:hover rect,.br-lpb:focus-visible rect{fill:#E8584E;stroke:#fff}',
    '.br-tag.is-off{border-color:var(--st-amber-line);color:var(--st-amber-fg);background:var(--st-amber-bg)}',
    '.br-st-pb{all:unset;box-sizing:border-box;cursor:pointer;margin:2px 0 6px 38px;display:inline-flex;align-items:center;height:20px;padding:0 9px;border-radius:999px;background:var(--st-ruby-dot);color:#fff;font-size:11.5px;font-weight:600;white-space:nowrap}',
    '.br-st-pb:hover{filter:brightness(1.1)}',
    '.br-st-pb:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}',
    '.br-pbpop{position:fixed;z-index:60;width:min(340px,calc(100vw - 24px));background:var(--color-surface);color:var(--color-text);border:1px solid var(--st-ruby-line);border-radius:var(--radius-lg,8px);box-shadow:var(--shadow-lg);padding:12px 14px;display:flex;flex-direction:column;gap:5px}',
    '.br-pbpop[hidden]{display:none}',
    '.br-pbpop b{font-size:15px;font-weight:600}',
    '.br-pbpop p{margin:0;font-size:13px;color:var(--color-neutral-700)}',
    '.br-pb-h{display:flex;justify-content:space-between;align-items:center}',
    '.br-pb-k{font-family:var(--font-mono);font-size:11.5px;color:var(--st-ruby-fg);background:var(--st-ruby-bg);border-radius:var(--radius,4px);padding:1px 7px}',
    '.br-pb-x{all:unset;cursor:pointer;width:24px;height:24px;display:grid;place-items:center;border-radius:var(--radius,4px);color:var(--color-neutral-600);font-size:16px}',
    '.br-pb-x:hover{background:var(--color-bg)}',
    '.br-pb-x:focus-visible{outline:2px solid var(--accent-fill)}',
    '.br-pb-w{font-size:12px;color:var(--color-neutral-600)}',
    '.br-pb-c{font-size:10.5px;color:var(--cap-ink,var(--color-quiet));margin-top:6px}',
    /* THE STACK (10 Oct 2026): drawn over the stage like the lanes; the panel swaps the Brain's sections for its own */
    '.br-stack{position:absolute;inset:0;overflow:hidden}',
    '.br-stack[hidden],.br-stk[hidden]{display:none}',
    '.br-stack svg{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.br-root.is-stack .br-stage canvas,.br-root.is-stack #br-rot,.br-root.is-stack .br-zoom,.br-root.is-stack #br-tip,.br-root.is-stack .br-ov-tr{display:none}',
    '.br-root.is-stack .br-panel > .br-psec{display:none}',
    '.br-sk-wire{fill:none;stroke:#2F5A54;stroke-width:2}',
    '.br-sk-flow{fill:none;stroke:' + BRAIN_GOLD + ';stroke-width:2;stroke-dasharray:4 8;animation:br-sk-march 1s linear infinite;opacity:.45}',
    '@keyframes br-sk-march{to{stroke-dashoffset:-12}}',
    '.br-sk-n{cursor:pointer;outline:none}',
    '#br-sk-parcel{pointer-events:none}',
    '.br-sk-ring{fill:#05201D;stroke-width:2;transition:fill var(--dur-2)}',
    '.br-sk-n.is-lit .br-sk-ring{fill:color-mix(in srgb,var(--c) 22%,#05201D)}',
    '.br-sk-halo{fill:none;stroke:var(--c);stroke-width:1.2;opacity:0;transform-box:fill-box;transform-origin:center}',
    '.br-sk-n.is-here .br-sk-halo{opacity:1;animation:br-sk-halo 1.8s ease-out infinite}',
    '@keyframes br-sk-halo{from{transform:scale(1);stroke-opacity:.9}to{transform:scale(1.8);stroke-opacity:0}}',
    '.br-sk-t1{fill:#9FC2BB;font:500 12.5px Geist,"IBM Plex Sans",system-ui,sans-serif}',
    '.br-sk-n.is-lit .br-sk-t1{fill:#EAF2F0}',
    '.br-sk-t2{fill:#7FA59E;font:400 10.5px "Geist Mono",ui-monospace,monospace}',
    '.br-sk-ic{fill:var(--c);font:600 12px "Geist Mono",ui-monospace,monospace}',
    '.br-sk-n:not(.is-lit):not(.is-here){opacity:.62}',
    '.br-sk-n:focus-visible .br-sk-ring,.br-sk-n:hover .br-sk-ring{stroke:#F2F7F6}',
    '@media (prefers-reduced-motion:reduce){.br-sk-flow{animation:none}.br-sk-n.is-here .br-sk-halo{animation:none;opacity:0}.br-sk-ring{transition:none}}',
    '.br-stk-sub{display:block;color:var(--color-quiet);font-family:var(--font-mono);font-size:11px}',
    '.br-st.is-done .br-stk-sub{color:var(--color-neutral-500)}',
    '.br-stk-open{margin:2px 0 8px 38px;display:flex;flex-direction:column;gap:9px;font-size:13px;color:var(--color-text)}',
    '.br-stk-open p{margin:0}',
    '.br-stk-like{color:var(--color-neutral-600)}',
    '.br-stk-like b{font-weight:600;color:var(--color-text)}',
    '.br-stk-say{border-left:2px solid var(--st-amber-dot,var(--st-amber-fg));padding:7px 10px;background:var(--st-amber-bg);color:var(--color-text);font-size:12.5px;border-radius:0 var(--radius,4px) var(--radius,4px) 0}',
    '.br-stk-say b{display:block;font-size:10.5px;color:var(--st-amber-fg);font-weight:600;margin-bottom:2px}',
    '.br-stk-more summary{cursor:pointer;color:var(--accent-ink,var(--accent-fill));font-weight:500;list-style:none}',
    '.br-stk-more summary::-webkit-details-marker{display:none}',
    '.br-stk-more summary::before{content:"+ ";font-family:var(--font-mono)}',
    '.br-stk-more[open] summary::before{content:"− "}',
    '.br-stk-more summary:focus-visible,.br-stk-term:focus-visible{outline:2px solid var(--accent-fill);outline-offset:1px}',
    'ul.br-stk-facts{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:7px}',
    'ul.br-stk-facts li{display:flex;flex-direction:column;font-size:12.5px}',
    'ul.br-stk-facts li span:first-child{font-size:10.5px;color:var(--color-quiet)}',
    '.br-stk-term{border-bottom:1px dotted currentColor;cursor:help}',
    '.br-stk-gl{display:flex;flex-direction:column;gap:2px}',
    '.br-stk-gl div{display:grid;grid-template-columns:10px 92px minmax(0,1fr);gap:8px;align-items:baseline;padding:5px 2px;font-size:12.5px;color:var(--color-text)}',
    '.br-stk-gl i{width:8px;height:8px;border-radius:2px;align-self:center;box-shadow:0 0 0 1px color-mix(in srgb,var(--color-text) 22%,transparent)}',
    '.br-stk-gl span:first-of-type{color:var(--color-neutral-500)}',
    '.br-stk-gl b{font-weight:600}',
    'dl.br-stk-words{margin:0;display:flex;flex-direction:column;gap:8px}',
    '.br-stk-words dt{font-weight:600;font-size:13px;color:var(--color-text)}',
    '.br-stk-words dd{margin:0;color:var(--color-neutral-600);font-size:12.5px}',
    '.br-tip.br-stk-tip{position:fixed;z-index:60}',
    '@media (max-width:1100px){.br-root{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;height:auto;min-height:var(--view-h)}.br-stagecard{height:calc(var(--view-h) - 24px)}.br-panel{height:auto;min-height:0;max-height:70vh}}',
    '@media (max-width:760px){.br-bar .hint{display:none}.br-seg kbd{display:none}.br-cap-in{max-width:none}}'
  ].join('\n');
  const st = document.createElement('style'); st.id = 'brain-css'; st.textContent = css; document.head.appendChild(st);
}

/* ---------- the page ---------- */
function renderBrainPage(){
  const host = document.getElementById('content'); if (!host) return;
  brEnsureCss();
  if (_br && _br.raf){ cancelAnimationFrame(_br.raf); }
  host.innerHTML = '<div class="br-root" data-br-root>'
    + '<div class="br-stagecard">'
    + '<div class="br-stage" id="br-stage">'
    + '<canvas id="br-cv" aria-label="' + _brEsc(_brT('brn_aria')) + '"></canvas>'
    + '<div class="br-lanes" id="br-lanes" hidden></div>'
    + '<div class="br-stack" id="br-stack" hidden></div>'
    + '<div class="br-ov-tl"><div class="t" id="br-ov-t"></div><div class="s" id="br-ov-s"></div></div>'
    + '<div class="br-ov-tr"><button class="br-chip" id="br-chip-new" type="button" hidden><i></i><span></span></button></div>'
    + '<div class="br-cap"><div class="br-cap-in"><div class="br-cap-k"><i id="br-cap-dot"></i><span id="br-cap-k"></span></div><div class="br-cap-t" id="br-cap-t"></div></div></div>'
    + '<div class="br-tip" id="br-tip" hidden></div>'
    + '</div>'
    + '<div class="br-bar">'
    + '<div class="br-seg" role="group" aria-label="' + _brEsc(_brT('brn_view_group')) + '">' + BR_VIEW_KEYS.map((v, i) => '<button type="button" data-br-view="' + i + '" aria-pressed="false">' + _brEsc(_brT('brn_view_' + v)) + ' <kbd>' + (i + 1) + '</kbd></button>').join('') + '</div>'
    + '<button class="br-btn" id="br-play" type="button"></button>'
    + '<button class="br-btn" id="br-replay" type="button"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.5M3 2.5V5h2.5"/></svg>' + _brEsc(_brT('brn_replay')) + '</button>'
    + '<div class="br-seg is-mono" role="group" aria-label="' + _brEsc(_brT('brn_speed')) + '">' + [.5, 1, 2].map(s => '<button type="button" data-br-speed="' + s + '">' + s + '×</button>').join('') + '</div>'
    + '<button class="br-btn" id="br-rot" type="button"></button>'
    + '<div class="br-seg is-mono br-zoom" role="group" aria-label="' + _brEsc(_brT('brn_zoom_label')) + '"><button type="button" id="br-zout" aria-label="' + _brEsc(_brT('brn_zoom_out')) + '">−</button><button type="button" id="br-zfit" title="' + _brEsc(_brT('brn_zoom_fit')) + '">100%</button><button type="button" id="br-zin" aria-label="' + _brEsc(_brT('brn_zoom_in')) + '">+</button></div>'
    + '<span class="sp"></span><span class="hint">' + _brEsc(_brT('brn_hint')) + '</span>'
    + '</div></div>'
    + '<aside class="br-panel" id="br-panel">'
    + '<div class="br-psec"><div class="br-ph"><h3>' + _brEsc(_brT('brn_flows')) + '</h3><span>' + _brEsc(_brT('brn_flows_n', { n: BRAIN_FLOWS.length })) + '</span></div><div class="br-flows">' + brFlowsHtml() + '</div></div>'
    + '<div class="br-psec"><div class="br-fh"><h2 id="br-fl-title"></h2><span id="br-fl-count"></span></div><p class="br-flead" id="br-fl-lead"></p><ol class="br-steps" id="br-steps"></ol></div>'
    + '<div class="br-psec" id="br-upd-sec"><div class="br-ph" title="' + _brEsc(_brT('brn_updates_title')) + '"><h3>' + _brEsc(_brT('brn_updates')) + '</h3><span>' + _brEsc(_brT('brn_updates_sub')) + '</span></div>'
    + '<div class="br-upds" id="br-upds"></div><p class="br-pfoot">' + _brEsc(_brT('brn_upd_foot')) + '</p></div>'
    + '<div class="br-stk" id="br-stk-panel" hidden></div>'
    + '</aside>'
    + '<div class="br-tip br-stk-tip" id="br-stk-tip" role="tooltip" hidden></div>'
    + '<div class="br-pbpop" id="br-pbpop" role="dialog" aria-label="' + _brEsc(_brT('brn_pb_dialog')) + '" hidden></div></div>';

  const prevView = _brView;
  _br = brFresh();
  const b = _br;
  b.cv = document.getElementById('br-cv'); b.ctx = b.cv.getContext('2d');
  const stage = document.getElementById('br-stage');
  const fit = () => { if (_br !== b || !stage.isConnected) return; const r = stage.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1); b.W = r.width; b.H = r.height; b.cv.width = Math.max(1, b.W * dpr); b.cv.height = Math.max(1, b.H * dpr); b.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit();
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(stage);
  brWireCanvas(b.cv);
  brWirePage(host.querySelector('[data-br-root]'));
  b.w = [0, 0, 0]; b.w[prevView < BRAIN_LANES_VIEW ? prevView : 0] = 1; b.wFrom = b.w.slice(); b.wTo = b.w.slice();
  brSetView(prevView);
  brPaintRot(); brPaintSpeed(); brPaintZoom(); brPaintUpdates();
  brPlayFlow(BRAIN_FLOWS[0]);
  b.last = performance.now(); b.raf = requestAnimationFrame(brFrame);
  if (typeof setActiveNav === 'function') setActiveNav('brain');
  Promise.resolve(brLoadMap()).catch(err => globalThis.hatiQuiet?.('views/brain:renderBrainPage', err));
}
/* ONE DELEGATED LISTENER PER ROOT, read off the element at press time. */
function brWirePage(root){
  if (!root || root.dataset.brBound) return;
  root.dataset.brBound = '1';
  const term = e => (e.target && e.target.closest) ? e.target.closest('[data-br-term]') : null;
  root.addEventListener('mouseover', e => { const w = term(e); if (w) brStackTip(w); });
  root.addEventListener('mouseout', e => { if (term(e)) brStackTip(null); });
  root.addEventListener('focusin', e => { const w = term(e); brStackTip(w); });
  root.addEventListener('focusout', e => { if (term(e)) brStackTip(null); });
  const pn = root.querySelector('#br-panel'); if (pn) pn.addEventListener('scroll', () => brStackTip(null), { passive: true });
  root.addEventListener('click', ev => {
    const t = ev.target && ev.target.closest ? ev.target : null; if (!t || !_br) return;
    const pb = t.closest('[data-br-pb]'); if (pb){ ev.stopPropagation(); brPbOpen(+pb.getAttribute('data-br-pb'), pb); return; }
    if (t.closest('[data-br-pbx]')){ brPbClose(true); return; }
    if (t.closest('#br-pbpop')) return;
    brPbClose();
    const v = t.closest('[data-br-view]'); if (v){ brSetView(+v.getAttribute('data-br-view')); return; }
    const tr = t.closest('[data-br-stk-trip]'); if (tr){ brStackPickTrip(+tr.getAttribute('data-br-stk-trip')); return; }
    const so = t.closest('[data-br-stk-stop]'); if (so){ brStackGo(+so.getAttribute('data-br-stk-stop'), true); return; }
    if (brStackOn() && t.closest('#br-play')){ _brStk.playing = !_brStk.playing; brPaintPlay(); return; }
    if (brStackOn() && t.closest('#br-replay')){ brStackReplay(); return; }
    const fl = t.closest('[data-br-flow]'); if (fl){ const f = BRAIN_FLOWS.find(x => x.id === fl.getAttribute('data-br-flow')); if (f) brPlayFlow(f); return; }
    const st = t.closest('[data-br-step]'); if (st){ if (_br.player.f) brPlayFlow(_br.player.f, +st.getAttribute('data-br-step')); return; }
    const up = t.closest('[data-br-upd]'); if (up){ const u = ((_brMap && _brMap.builds) || []).find(x => x.key === up.getAttribute('data-br-upd')); if (u) brShowUpdate(u); return; }
    const sp = t.closest('[data-br-speed]'); if (sp){ _br.speed = +sp.getAttribute('data-br-speed'); brPaintSpeed(); return; }
    if (t.closest('#br-play')){ if (_br.player.done || !_br.player.f) brPlayFlow(_br.player.f || BRAIN_FLOWS[0]); else { _br.player.playing = !_br.player.playing; brPaintPlay(); } return; }
    if (t.closest('#br-replay')){ brPlayFlow(_br.player.f || BRAIN_FLOWS[0]); return; }
    if (t.closest('#br-rot')){ _br.autoRot = !_br.autoRot; brPaintRot(); return; }
    if (t.closest('#br-zin')){ brZoomAt(1.4, _br.W / 2, _br.H * _br.CY); return; }
    if (t.closest('#br-zout')){ brZoomAt(1 / 1.4, _br.W / 2, _br.H * _br.CY); return; }
    if (t.closest('#br-zfit')){ brZoomReset(); return; }
    if (t.closest('#br-chip-new')){
      const sec = document.getElementById('br-upd-sec'), pn = document.getElementById('br-panel');
      if (sec && pn) pn.scrollTo({ top: sec.offsetTop - pn.offsetTop, behavior: _br.RM ? 'auto' : 'smooth' });
      const u = _brMap && (_brMap.builds || []).find(x => x.diff && (x.diff.born || []).length); if (u) brShowUpdate(u);
    }
  });
}
/* The keys: 1 2 3 and the arrows choose the view, + − 0 zoom, Space plays.
   Armed once, and asked only while this page is the one on screen. */
function brKeys(e){
  if (!_br || typeof state === 'undefined' || !state || state.view !== 'brain') return;
  if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key, nv = BR_VIEW_KEYS.length;
  if (k === 'Escape' && brPbClose(true)){ e.preventDefault(); return; }
  /* a box or a red label on the lanes is pressed by Enter or Space too */
  const g = e.target && e.target.closest ? e.target.closest('.br-lb,.br-lpb,.br-sk-n') : null;
  if (g && (k === 'Enter' || k === ' ')){ e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (k >= '1' && k <= String(nv)) brSetView(+k - 1);
  /* on Stack the arrows move the parcel one stop; the number keys still change the view */
  else if (brStackOn() && (k === 'ArrowRight' || k === 'ArrowLeft')){ e.preventDefault(); brStackGo(_brStk.cur + (k === 'ArrowRight' ? 1 : -1), true); }
  else if (k === 'ArrowRight'){ brSetView((_brView + 1) % nv); e.preventDefault(); }
  else if (k === 'ArrowLeft'){ brSetView((_brView + nv - 1) % nv); e.preventDefault(); }
  else if (k === '+' || k === '='){ brZoomAt(1.25, _br.W / 2, _br.H * _br.CY); }
  else if (k === '-'){ brZoomAt(1 / 1.25, _br.W / 2, _br.H * _br.CY); }
  else if (k === '0'){ brZoomReset(); }
  else if (k === ' ' && !(e.target && e.target.closest && e.target.closest('button'))){ e.preventDefault(); const p = document.getElementById('br-play'); if (p) p.click(); }
}
if (typeof document !== 'undefined' && !document._brKeysWired){ document._brKeysWired = true; document.addEventListener('keydown', brKeys); }

Object.assign(window, { renderBrainPage, brPendingParts, brBuild, brUpdWhat, brUpdTitle, brUpdatesHtml, brLoadMap, brSetView, brPlayFlow, brShowUpdate,
  BRAIN_REG_COLOR, BRAIN_NEW_DAYS, BRAIN_PENDING_MAX, BRAIN_STEP_S,
  BRAIN_LANES_VIEW, BR_VIEW_KEYS, BR_LANE_GATES, brStepGatesOff, brStepProblems, brStepChanged, brLanesHtml, brLanesPaint, brLanesSub, brPbOpen, brPbClose,
  BRAIN_STACK_VIEW, BR_STACK_TRIPS, BR_STACK_WORDS, brStackPaint, brStackVars, brStackGo, brStackPickTrip, brPlace, brPlacePut });
