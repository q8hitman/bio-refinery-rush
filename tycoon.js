/* Bio-Refinery Tycoon — game logic */
'use strict';
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');
const LINE = Object.fromEntries(T.LINES.map(l => [l.id, l]));
const BUY = Object.fromEntries(T.BUYERS.map(b => [b.id, b]));
const SLOW = {column: 1.6, rack: 1.5, bin: 1.6, dome: 1.6, ferment: 1.5, still: 1.3, roast: 1.3, membrane: 1.3};

/* ---------------- save ---------------- */
const KEY = 'brt_save_v1';
const DEF = {name: '', char: 'boy', rushDone: false, bestRush: 0, runs: 0, muted: false, device: '', emp: null, empBest: 0, empPosted: 0};
let SV;
try { SV = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { SV = Object.assign({}, DEF); }
if (!SV.device) SV.device = Math.random().toString(36).slice(2, 10);
// carry name/character over from the earlier sorting game, if any
try { const old = JSON.parse(localStorage.getItem('brr_save_v1') || 'null'); if (old && !SV.name && old.name) { SV.name = old.name; SV.char = old.char || 'boy'; } } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) {} };

/* ---------------- sprites ---------------- */
function mkSprite(rows) {
  const c = document.createElement('canvas'); c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length;
  const x = c.getContext('2d');
  rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = BR.PAL[r[i]]; if (col && r[i] !== '.') { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
  return c;
}
const CHSPR = {}; for (const k in BR.CHARS) CHSPR[k] = mkSprite(BR.CHARS[k].rows);
function drawTo(cv, spr) { cv.width = spr.width; cv.height = spr.height; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(spr, 0, 0); }
const IMG = {}; ['cool', 'point', 'yay', 'talk'].forEach(k => { IMG[k] = new Image(); IMG[k].src = 'img/khalas_' + k + '.png'; });
// optional Gemini machine art: img/m_<type>.png (used when present)
const MIMG = {}; Object.keys(T.MACH).forEach(k => { const i = new Image(); i.onload = () => { MIMG[k] = i; }; i.src = 'img/m_' + k + '.png'; });

const BIMG = {}; T.BUYERS.forEach(b => { const i = new Image(); i.onload = () => { BIMG[b.id] = true; }; i.src = 'img/b_' + b.id + '.png'; });
const picHTML = b => BIMG[b.id] ? '<img src="img/b_' + b.id + '.png" alt="">' : b.pic;

/* ---------------- audio ---------------- */
let AC = null, master = null, musicGain = null, musicTimer = null, step = 0;
function audio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = SV.muted ? 0 : 0.5; master.connect(AC.destination); musicGain = AC.createGain(); musicGain.gain.value = 0.18; musicGain.connect(master); } catch (e) { AC = null; }
  return AC;
}
function tone(f, d = 0.08, type = 'square', vol = 0.2, to = 0, dest) {
  if (!AC || SV.muted) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + 0.02);
}
const SFX = {
  tap: () => tone(220 + Math.random() * 60, 0.05, 'square', 0.12),
  done: () => tone(660, 0.05, 'triangle', 0.1),
  coin: () => { tone(988, 0.06, 'square', 0.15); setTimeout(() => tone(1319, 0.14, 'square', 0.15), 60); },
  cash: () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.09, 'square', 0.16), i * 60)),
  build: () => [196, 262, 330, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.18), i * 80)),
  bad: () => tone(170, 0.25, 'sawtooth', 0.2, 60),
  press: () => tone(300, 0.04, 'square', 0.1),
  talk: () => tone(500 + Math.random() * 200, 0.03, 'square', 0.05),
  end: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'square', 0.18), i * 110))
};
const BASS = [45, 45, 57, 45, 41, 41, 53, 41, 48, 48, 60, 48, 43, 43, 55, 43];
const ARP = [69, 72, 76, 72, 65, 69, 72, 69, 67, 72, 76, 72, 67, 71, 74, 71];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function musicOn(fast) {
  if (!audio() || musicTimer) return;
  const tick = () => {
    if (!SV.muted && AC) {
      const i = step % 16, bar = Math.floor(step / 16) % 4;
      if (step % 2 === 0) tone(mtof(BASS[(bar * 4 + (i >> 2)) % 16]), 0.18, 'triangle', 0.5, 0, musicGain);
      tone(mtof(ARP[(bar * 4 + i % 4) % 16] + (i >= 8 ? 12 : 0)), 0.07, 'square', 0.1, 0, musicGain);
      if (i % 4 === 0) tone(90, 0.05, 'sine', 0.4, 50, musicGain);
    }
    step++;
    musicTimer = setTimeout(tick, G && G.mode === 'rush' && G.time < 15 ? 100 : 135);
  };
  tick();
}
function musicOff() { clearTimeout(musicTimer); musicTimer = null; }

/* ---------------- UI helpers ---------------- */
let cur = 's-title';
function show(id) { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); cur = id; }
const toastQ = []; let toastBusy = false;
function toast(title, text, cls = '') { toastQ.push([title, text, cls]); if (!toastBusy) nextToast(); }
function nextToast() {
  const n = toastQ.shift(); if (!n) { toastBusy = false; return; }
  toastBusy = true; const t = document.createElement('div'); t.className = 'toast ' + n[2];
  t.innerHTML = (n[0] ? '<b>' + esc(n[0]) + '</b>' : '') + esc(n[1] || '');
  $('toasts').appendChild(t); setTimeout(() => { t.remove(); nextToast(); }, 2300);
}

/* ---------------- game state ---------------- */
let G = null;
const SPEED = {rush: 3, inf: 1};
const BASE_T = 4.2;          // seconds per machine step at level 0 (normal speed)
const CAP = {rush: 12, inf: 30};

function newFactory(id) {
  const L = LINE[id];
  return {id, lv: L.steps.map(() => 0), stock: 0, items: [], mach: L.steps.map(() => ({it: null, t: 0, shake: 0, fx: []})), spawnT: 0, made: 0, earned: 0, blockedT: 0, path: null};
}
function newGame(mode) {
  G = {mode, money: 20000, earned: 0, salesN: 0, made: 0, time: 90, tPlay: 0, fac: {}, order: [], view: 'city', cur: null, upMode: false,
       dyn: {}, hagCd: {}, ev: null, evT: 60, lastTap: 0, ended: false, paused: false, tut: mode === 'rush' ? 0 : -1, tutT: 0, taps: 0, flags: {}, lastKD: 20000};
  T.BUYERS.forEach(b => { G.dyn[b.id] = 1; });
}
function loadEmpire() {
  newGame('inf');
  const E = SV.emp;
  if (E) {
    G.money = E.money; G.earned = E.earned || 0; G.salesN = E.salesN || 0; G.made = E.made || 0;
    (E.order || []).forEach(id => { if (!LINE[id]) return; const f = newFactory(id); f.lv = (E.lv[id] || f.lv).slice(0, f.lv.length); while (f.lv.length < LINE[id].steps.length) f.lv.push(0); f.stock = E.stock[id] || 0; G.fac[id] = f; G.order.push(id); });
    // offline production (capped, at 30%)
    const away = clamp((Date.now() - (E.t || Date.now())) / 1000, 0, 7200);
    if (away > 120 && G.order.length) {
      let kd = 0; G.order.forEach(id => { kd += rateOf(id) * away * 0.3; });
      kd = Math.round(kd);
      if (kd > 0) { G.money += kd; G.earned += kd; setTimeout(() => toast('WHILE YOU WERE AWAY', 'Your factories made ' + fmt(kd) + ' KD (night shift at 30%).'), 600); }
    }
  }
}
function saveEmpire() {
  if (!G || G.mode !== 'inf') return;
  const lv = {}, stock = {}; G.order.forEach(id => { lv[id] = G.fac[id].lv; stock[id] = G.fac[id].stock + G.fac[id].items.length * 0; });
  SV.emp = {money: Math.round(G.money), earned: Math.round(G.earned), salesN: G.salesN, made: G.made, order: G.order, lv, stock, t: Date.now()};
  SV.empBest = Math.max(SV.empBest || 0, Math.round(G.earned));
  save();
}
const spd = () => SPEED[G.mode];
function stepTime(f, i) { const s = LINE[f.id].steps[i]; return BASE_T * (SLOW[s.m] || 1) / (1 + 0.6 * f.lv[i]) / spd(); }
function rateOf(id) { const f = G.fac[id], L = LINE[id]; let mx = 0; L.steps.forEach((s, i) => { mx = Math.max(mx, BASE_T * (SLOW[s.m] || 1) / (1 + 0.6 * f.lv[i])); }); return (L.price + L.gate) / mx; }
function upCost(f, i) { return Math.round(LINE[f.id].cost * 0.06 * Math.pow(f.lv[i] + 1, 1.6) / 10) * 10; }
function capOf() { return CAP[G.mode]; }
function totalStock() { let n = 0; G.order.forEach(id => { n += G.fac[id].stock; }); return n; }
function priceOf(lineId, buyerId) {
  let p = LINE[lineId].price * BUY[buyerId].buys[lineId] * G.dyn[buyerId];
  if (G.ev && G.ev.fx.price && G.ev.fx.price[lineId]) p *= G.ev.fx.price[lineId];
  return Math.round(p);
}

/* ---------------- factory layout (logical 360 x 480) ---------------- */
const CW = 360, CH = 560;
function layout(f) {
  if (f.path) return f.path;
  const n = LINE[f.id].steps.length, rows = Math.ceil(n / 2);
  const ys = rows === 2 ? [150, 380] : [96, 268, 440];
  const xs = [100, 262];
  const slots = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / 2), c = i % 2, dir = r % 2 === 0 ? c : 1 - c; slots.push({x: xs[dir], y: ys[r], r}); }
  // belt polyline (y = machine base + 34)
  const pts = []; const by = r => ys[r] + 40;
  pts.push({x: -20, y: by(0)});
  for (let r = 0; r < rows; r++) {
    const ltr = r % 2 === 0, y = by(r);
    if (r > 0) pts.push({x: ltr ? 16 : 344, y});
    if (r < rows - 1) pts.push({x: ltr ? 344 : 16, y});
    else pts.push({x: ltr ? 300 : 60, y});
  }
  // cumulative distances
  let d = 0; pts[0].d = 0;
  for (let i = 1; i < pts.length; i++) { d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].d = d; }
  const total = d;
  const at = s => { s = clamp(s, 0, total); for (let i = 1; i < pts.length; i++) if (s <= pts[i].d) { const a = pts[i - 1], b = pts[i], k = (s - a.d) / ((b.d - a.d) || 1); return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k}; } return {x: pts[pts.length - 1].x, y: pts[pts.length - 1].y}; };
  // machine distance along belt: project slot x on its row segment
  slots.forEach(sl => {
    const y = by(sl.r); let best = 0, bd = 1e9;
    for (let s = 0; s <= total; s += 2) { const p = at(s); const e = Math.abs(p.x - sl.x) + Math.abs(p.y - y) * 3; if (e < bd) { bd = e; best = s; } }
    sl.d = best;
  });
  const end = pts[pts.length - 1];
  f.path = {pts, total, at, slots, rows, ys, end, wh: {x: rows % 2 === 1 ? 330 : 30, y: by(rows - 1)}};
  return f.path;
}

/* ---------------- simulation ---------------- */
const BELT_V = 95; // logical px / s (x speed)
const GAP = 24;
function simFactory(f, dt) {
  const P = layout(f), L = LINE[f.id], n = L.steps.length, v = BELT_V * spd();
  // machines
  f.mach.forEach((m, i) => {
    m.shake = Math.max(0, m.shake - dt * 4);
    if (m.it) {
      if (!m.out) { m.t += dt; if (m.t >= stepTime(f, i)) { m.out = true; m.it.stage = i; } }
      if (m.out) {
        // try to release onto belt
        const s0 = P.slots[i].d + 14;
        const blocked = f.items.some(o => o.s >= s0 - 4 && o.s < s0 + GAP);
        if (!blocked) { m.it.s = s0; m.it.next = i + 1; m.it.gone = false; m.it.wait = 0; f.items.push(m.it); m.it = null; m.out = false; m.t = 0; if (G.view === 'fac' && G.cur === f.id) SFX.done(); }
      }
    }
  });
  // items on belt: sort by s descending, move toward target respecting spacing
  f.items.sort((a, b) => b.s - a.s);
  let ahead = Infinity;
  for (const it of f.items) {
    const tgt = it.next < n ? P.slots[it.next].d : P.total;
    let lim = Math.min(tgt, ahead - GAP);
    if (it.next < n && f.mach[it.next].it && lim > tgt - GAP) lim = Math.min(lim, tgt - GAP); // queue before busy machine
    if (it.s < lim) it.s = Math.min(lim, it.s + v * dt);
    it.wait = it.s >= lim - 0.5 ? (it.wait || 0) + dt : 0;
    ahead = it.s;
    // enter machine
    if (it.next < n && it.s >= tgt - 0.5 && !f.mach[it.next].it) { f.mach[it.next].it = it; f.mach[it.next].t = 0; it.gone = true; }
    // reach warehouse
    if (it.next >= n && it.s >= P.total - 0.5) {
      if (f.stock < capOf()) { f.stock++; f.made++; G.made++; it.gone = true; if (G.view === 'fac' && G.cur === f.id) { addFx(P.wh.x, P.wh.y - 20, '+1 ' + L.out, '#ffd23f'); SFX.coin(); } }
      else { f.blockedT += dt; }
    }
  }
  f.items = f.items.filter(i => !i.gone);
  // supplier truck: new raw batch
  f.spawnT -= dt;
  const first = f.items.length ? Math.min(...f.items.map(i => i.s)) : Infinity;
  if (f.spawnT <= 0 && first > GAP + 4) {
    f.items.push({s: 0, next: 0, stage: -1, id: Math.random()});
    const gate = L.gate * (G.ev && G.ev.fx.gate && G.ev.fx.gate[f.id] ? G.ev.fx.gate[f.id] : 1);
    G.money += gate; G.earned += gate; f.earned += gate;
    if (G.view === 'fac' && G.cur === f.id) addFx(60, P.ys[0] - 4, '+' + gate + ' KD gate fee', '#7ccf4a');
    // spawn a bit faster than the fastest machine so a bottleneck can form
    let mn = Infinity; L.steps.forEach((s, i) => { mn = Math.min(mn, stepTime(f, i)); });
    f.spawnT = mn * 0.95;
  }
}
function bottleneck(f) {
  // machine with the longest queue in front of it
  const P = layout(f); let best = -1, bq = 1;
  f.mach.forEach((m, i) => { const q = f.items.filter(it => it.next === i && it.wait > 0.3 && P.slots[i].d - it.s < GAP * 4).length; if (q > bq) { bq = q; best = i; } });
  return best;
}

/* ---------------- canvas ---------------- */
const cv = $('cv'), cx = cv.getContext('2d');
let K = 1;
function fitCanvas() {
  const fac = $('fac'); const w = fac.clientWidth, h = fac.clientHeight - 30;
  if (w <= 0 || h <= 0) return;
  const s = Math.min(w / CW, h / CH);
  cv.style.width = Math.floor(CW * s) + 'px'; cv.style.height = Math.floor(CH * s) + 'px';
  const dpr = window.devicePixelRatio || 1; K = s * dpr;
  cv.width = Math.round(CW * K); cv.height = Math.round(CH * K);
}
addEventListener('resize', () => { if (G && G.view === 'fac') fitCanvas(); });
const R = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(x, y, w, h); };
function OB(x, y, w, h, c, line = '#120c1c') { R(x - 2, y - 2, w + 4, h + 4, line); R(x, y, w, h, c); }
function circ(x, y, r, c) { cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill(); }
function txt(s, x, y, size = 10, col = '#fff', align = 'center', w = 700) {
  cx.font = w + ' ' + size + 'px "Pixelify Sans","Noto Kufi Arabic",sans-serif'; cx.textAlign = align; cx.textBaseline = 'middle';
  cx.fillStyle = '#000'; cx.fillText(s, x + 1, y + 1); cx.fillStyle = col; cx.fillText(s, x, y);
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = clamp(Math.round(r * k), 0, 255); g = clamp(Math.round(g * k), 0, 255); b = clamp(Math.round(b * k), 0, 255); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); };

let fx = [];
function addFx(x, y, s, col) { fx.push({x, y, s, col, t: 0}); }
let parts = [];
function puff(x, y, col, n = 4, up = -30) { for (let i = 0; i < n; i++) parts.push({x, y, vx: rnd(-12, 12), vy: rnd(up, up / 3), life: rnd(0.5, 1), t: 0, col, s: rnd(2, 4)}); }

function drawMachine(type, x, y, work, t, lvl) {
  // (x,y) = centre of machine; machine roughly 104 x 84, base at y+34
  const M = T.MACH[type], c = M.col, d = shade(c, 0.7), l = shade(c, 1.25);
  const sh = work ? Math.sin(t * 40) * (type === 'sieve' ? 2.5 : 0.8) : 0;
  cx.save(); cx.translate(Math.round(x + sh), Math.round(y));
  if (MIMG[type]) {
    const im = MIMG[type], s = Math.min(112 / im.width, 100 / im.height), w = im.width * s, h = im.height * s;
    const sq = work ? 1 + Math.sin(t * 18) * 0.025 : 1;   // squash & stretch while working
    cx.imageSmoothingEnabled = true; cx.drawImage(im, -w / 2 * (2 - sq), 34 - h * sq, w * (2 - sq), h * sq); cx.imageSmoothingEnabled = false;
    if (work) {
      if (type === 'tank' && Math.random() < 0.4) puff(x + rnd(-10, 10), y + 34 - h, '#ffffff', 1, -40);
      if (type === 'wash' && Math.random() < 0.4) puff(x + rnd(-30, 30), y - 20, '#bfe6ff', 1, -25);
      if (type === 'column') for (let k = 0; k < 3; k++) circ(rnd(-6, 6), 20 - ((t * 50 + k * 23) % 70), 2, '#ffffffcc');
      if (type === 'dryer' && Math.random() < 0.3) puff(x + rnd(-8, 8), y + 30, '#fffdf0', 1, 10);
      if (type === 'filter') R(-2, 30, 4, 4 + (t * 20 % 6), '#ffd27a');
      if (type === 'pack') R(-4, -40 + (Math.sin(t * 10) + 1) * 6, 8, 8, '#c08a4a');
      if (type === 'dome') { R(w / 2 - 14, 34 - h - 8 - Math.random() * 4, 6, 8, '#ffb000'); R(w / 2 - 13, 34 - h - 12, 4, 4, '#ffe040'); }
      if ((type === 'gen' || type === 'roast') && Math.random() < 0.35) puff(x + w * 0.3, y + 34 - h, '#777', 1, -35);
      if (type === 'roast') R(-6, 20, 12, 6, Math.random() < 0.5 ? '#ffd23f' : '#ff6a1a');
      if (type === 'mill' && Math.random() < 0.3) puff(x + rnd(-10, 10), y + 10, '#d8c8a8', 1, 15);
      if (type === 'ferment') for (let k = 0; k < 3; k++) circ(rnd(-14, 14), 10 - ((t * 30 + k * 19) % 50), 2, '#ffffffaa');
      if (type === 'bin') for (let k = 0; k < 5; k++) R(-30 + k * 13 + Math.sin(t * 9 + k) * 3, 34 - h + 10, 4, 3, '#f0e0b0');
      if (type === 'still' && Math.random() < 0.4) circ(w / 2 - 10, 20 + (t * 20 % 10), 2, '#bfe6ff');
      if (type === 'gen') txt('⚡', 0, 34 - h - 10, 14, Math.sin(t * 12) > 0 ? '#ffe040' : '#7a6a20');
      R(-w / 2, 34 - h - 6, 6, 6, Math.floor(t * 6) % 2 ? '#7ccf4a' : '#1a4a1a');
    }
    cx.restore(); return;
  }
  // legs / base
  R(-44, 30, 88, 6, '#2a2438'); R(-40, 26, 6, 8, '#555'); R(34, 26, 6, 8, '#555');
  const W = (x0, y0, w, h) => OB(x0, y0, w, h, c);
  switch (type) {
    case 'wash': W(-40, -26, 80, 52); circ(0, 0, 19, '#120c1c'); circ(0, 0, 16, '#9fd8ff');
      for (let k = 0; k < 3; k++) { const a = t * (work ? 9 : 1) + k * 2.1; R(Math.cos(a) * 9 - 3, Math.sin(a) * 9 - 3, 6, 6, '#ff9a1a'); }
      R(-40, -26, 80, 6, l); if (work) puff(rnd(-30, 30) + x, y - 30, '#bfe6ff', 1, -20); break;
    case 'tank': W(-26, -40, 52, 66); R(-26, -40, 52, 8, l); R(-18, -30, 8, 48, shade(c, 1.15));
      OB(30, -26, 6, 40, '#fff'); R(31, -10 + (work ? Math.sin(t * 6) * 3 : 0), 4, 24, '#e8413b');
      R(-34, 6, 8, 8, '#555'); if (work && Math.random() < 0.5) puff(x + rnd(-14, 14), y - 44, '#ffffff', 1, -40); break;
    case 'filter': W(-44, -20, 88, 44); for (let k = 0; k < 9; k++) R(-38 + k * 9, -14 + (work && k % 2 ? 2 : 0), 6, 32, k % 2 ? l : d);
      if (work) R(-2, 26, 4, 6, '#ffd27a'); break;
    case 'column': OB(-16, -48, 32, 76, '#cfefff'); R(-14, -46, 28, 72, '#bfe6ffaa'); R(-14, -6, 28, 32, '#fff2c0');
      for (let k = 0; k < 4; k++) circ(-6 + (k % 2) * 10, 20 - ((t * (work ? 40 : 8) + k * 17) % 60), 3, '#ffffffcc');
      R(-20, -50, 40, 6, '#888'); R(-20, 26, 40, 6, '#888'); break;
    case 'dryer': cx.fillStyle = '#120c1c'; cx.beginPath(); cx.moveTo(-34, -42); cx.lineTo(34, -42); cx.lineTo(8, 20); cx.lineTo(-8, 20); cx.closePath(); cx.fill();
      cx.fillStyle = c; cx.beginPath(); cx.moveTo(-31, -39); cx.lineTo(31, -39); cx.lineTo(6, 17); cx.lineTo(-6, 17); cx.closePath(); cx.fill();
      OB(-8, 18, 16, 8, '#888'); OB(26, -30, 14, 30, '#d8d0b8'); R(-31, -39, 62, 6, l);
      if (work) puff(x + rnd(-20, 20), y - 30, '#fffdf0', 1, -12); break;
    case 'mill': cx.fillStyle = '#120c1c'; cx.beginPath(); cx.moveTo(-30, -44); cx.lineTo(30, -44); cx.lineTo(14, -16); cx.lineTo(-14, -16); cx.closePath(); cx.fill();
      cx.fillStyle = l; cx.beginPath(); cx.moveTo(-27, -41); cx.lineTo(27, -41); cx.lineTo(12, -18); cx.lineTo(-12, -18); cx.closePath(); cx.fill();
      W(-32, -16, 64, 42); { const a = t * (work ? 8 : 0.5); circ(0, 5, 13, '#120c1c'); circ(0, 5, 11, '#bbb'); for (let k = 0; k < 6; k++) { const b = a + k * 1.047; R(Math.cos(b) * 12 - 2, 5 + Math.sin(b) * 12 - 2, 4, 4, '#bbb'); } circ(0, 5, 4, '#555'); } break;
    case 'pack': W(-42, -30, 60, 56); R(-42, -30, 60, 6, l); { const p = work ? (Math.sin(t * 10) + 1) * 8 : 0; OB(-18, -20 + p, 12, 18, '#ccc'); }
      OB(18, 10, 26, 8, '#444'); OB(22, -4, 14, 12, '#c08a4a'); R(22, 2, 14, 2, '#8a5a2a'); break;
    case 'spin': W(-34, -6, 68, 32); circ(0, -16, 22, '#120c1c'); circ(0, -16, 19, c); { const a = t * (work ? 14 : 0.5); for (let k = 0; k < 3; k++) { const b = a + k * 2.09; R(Math.cos(b) * 12 - 2, -16 + Math.sin(b) * 12 - 2, 4, 4, '#fff'); } } break;
    case 'membrane': for (let k = 0; k < 3; k++) { OB(-44, -36 + k * 20, 88, 12, k % 2 ? l : c); if (work) R(-40 + ((t * 60 + k * 30) % 80), -33 + k * 20, 6, 6, '#fff'); } R(-46, -40, 6, 66, '#888'); R(40, -40, 6, 66, '#888'); break;
    case 'roast': OB(-40, -26, 80, 36, c); R(-40, -26, 80, 6, l); for (let k = 0; k < 4; k++) R(-30 + k * 18, -20, 4, 24, d);
      if (work) for (let k = 0; k < 5; k++) { R(-30 + k * 14, 14 - Math.random() * 6, 6, 10, k % 2 ? '#ffd23f' : '#ff6a1a'); } OB(30, -42, 10, 16, '#666'); if (work) puff(x + 35, y - 46, '#666', 1, -30); break;
    case 'ferment': W(-28, -36, 56, 62); cx.fillStyle = '#120c1c'; cx.beginPath(); cx.arc(0, -36, 30, Math.PI, 0); cx.fill(); cx.fillStyle = l; cx.beginPath(); cx.arc(0, -36, 27, Math.PI, 0); cx.fill();
      OB(-4, -72, 8, 10, '#ddd'); if (work) circ(0, -78 - (t * 30 % 12), 3, '#ffffffcc'); R(-20, -20, 40, 30, shade(c, 0.85)); txt('🦠', 0, -6, 14); break;
    case 'still': OB(-12, -60, 24, 86, c); for (let k = 0; k < 6; k++) R(-12, -52 + k * 13, 24, 3, d); OB(16, -30, 26, 6, '#888'); OB(36, -30, 6, 40, '#888');
      circ(-26, 14, 13, '#120c1c'); circ(-26, 14, 11, '#cfefff'); R(-34, 14, 16, 8, '#e0f4ff'); if (work) R(37, 10 + (t * 20 % 10), 4, 4, '#bfe6ff'); break;
    case 'dome': cx.fillStyle = '#120c1c'; cx.beginPath(); cx.arc(0, 26, 44, Math.PI, 0); cx.fill(); cx.fillStyle = c; cx.beginPath(); cx.arc(0, 26, 41, Math.PI, 0); cx.fill();
      cx.fillStyle = l; cx.beginPath(); cx.arc(-10, 10, 18, Math.PI, 1.6 * Math.PI); cx.fill(); OB(30, -34, 6, 30, '#888');
      if (work) { R(30, -44 - Math.random() * 4, 6, 8, '#ffb000'); R(31, -48, 4, 4, '#ffe040'); } txt('CH₄', 0, 6, 11, '#e8ffd0'); break;
    case 'rack': W(-42, -44, 84, 70); for (let k = 0; k < 3; k++) { R(-38, -36 + k * 22, 76, 3, '#2a1a3a'); for (let j = 0; j < 4; j++) { OB(-34 + j * 19, -50 + k * 22 + 22 - 12, 12, 10, '#e8e0d0'); if (work || lvl > 0) circ(-28 + j * 19, -30 + k * 22 - 4 + Math.sin(t * 3 + j) * 0.6, 3, '#d8cbb0'); } } break;
    case 'bin': for (let k = 0; k < 2; k++) { OB(-42 + k * 44, -14, 40, 40, '#8a5a3a'); R(-42 + k * 44, -14, 40, 5, '#a8703a'); for (let j = 0; j < 6; j++) R(-36 + k * 44 + (j * 7 + Math.sin(t * 8 + j) * (work ? 3 : 1)), -6 + (j % 3) * 6, 5, 3, '#f0e0b0'); } break;
    case 'gen': W(-40, -26, 80, 52); R(-40, -26, 80, 6, l); OB(26, -46, 10, 20, '#666'); if (work && Math.random() < 0.4) puff(x + 31, y - 50, '#777', 1, -30);
      txt('⚡', 0, 2, 26, (work && Math.sin(t * 12) > 0) ? '#ffe040' : '#7a6a20'); break;
    case 'sieve': { const o = work ? Math.sin(t * 30) * 3 : 0; OB(-40 + o, -14, 80, 14, c); for (let k = 0; k < 9; k++) R(-36 + o + k * 9, -12, 2, 10, '#555'); R(-36, 0, 4, 26, '#666'); R(32, 0, 4, 26, '#666'); OB(-20, 14, 40, 10, '#5a4a3a'); } break;
    default: W(-40, -30, 80, 56);
  }
  cx.restore();
}

function drawLook(look, x, y, t) {
  // tray
  x = Math.round(x); y = Math.round(y);
  const c = look.c;
  switch (look.k) {
    case 'peel': for (let k = 0; k < 4; k++) { OB(x - 9 + k * 4, y - 8 - (k % 2) * 3, 7, 5, c); } break;
    case 'pile': OB(x - 9, y - 6, 18, 6, c); OB(x - 5, y - 11, 10, 5, shade(c, 1.15)); break;
    case 'liquid': OB(x - 8, y - 14, 16, 14, '#d8e4ee'); R(x - 6, y - 9, 12, 7, c); break;
    case 'gel': OB(x - 8, y - 14, 16, 14, '#d8e4ee'); R(x - 6, y - 12, 12, 10, c); R(x - 4, y - 10, 3, 3, '#fff'); break;
    case 'powder': OB(x - 10, y - 4, 20, 4, '#999'); cx.fillStyle = '#120c1c'; cx.beginPath(); cx.moveTo(x - 10, y - 4); cx.lineTo(x, y - 14); cx.lineTo(x + 10, y - 4); cx.fill(); cx.fillStyle = c; cx.beginPath(); cx.moveTo(x - 8, y - 5); cx.lineTo(x, y - 12); cx.lineTo(x + 8, y - 5); cx.fill(); break;
    case 'bag': OB(x - 8, y - 16, 16, 16, c); R(x - 8, y - 16, 16, 3, shade(c, 0.7)); R(x - 4, y - 10, 8, 5, '#fff'); break;
    case 'jar': OB(x - 7, y - 16, 14, 16, c); R(x - 7, y - 16, 14, 4, '#fff'); R(x - 4, y - 10, 8, 5, '#fff'); break;
    case 'bottle': OB(x - 6, y - 14, 12, 14, c); OB(x - 3, y - 19, 6, 4, '#5a8ab0'); break;
    case 'gas': circ(x, y - 8, 8, '#120c1c'); circ(x, y - 8, 6, c); txt('CH₄', x, y - 8, 6, '#1a3010'); break;
    case 'block': OB(x - 8, y - 14, 16, 14, c); R(x - 6, y - 12, 3, 3, shade(c, 0.8)); break;
    case 'chunk': OB(x - 9, y - 7, 8, 7, c); OB(x + 1, y - 9, 8, 9, shade(c, 0.9)); break;
    case 'bugs': OB(x - 9, y - 7, 18, 7, '#6a4a2a'); for (let k = 0; k < 4; k++) R(x - 7 + k * 4, y - 9 + Math.sin(t * 9 + k) * 1.5, 3, 3, c); break;
    case 'shroom': OB(x - 9, y - 4, 18, 4, '#5a4030'); for (let k = 0; k < 3; k++) { OB(x - 8 + k * 6, y - 11, 5, 4, c); R(x - 6 + k * 6, y - 7, 2, 3, '#f4eedd'); } break;
    case 'bolt': txt('⚡', x, y - 8, 16, c); break;
  }
}
function rawLook(L) { return L.steps[0].look; }

function renderFactory(t) {
  const f = G.fac[G.cur]; if (!f) return;
  const L = LINE[f.id], P = layout(f);
  cx.setTransform(K, 0, 0, K, 0, 0); cx.imageSmoothingEnabled = false;
  // floor + wall
  R(0, 0, CW, CH, '#2b2540');
  for (let y = 0; y < CH; y += 24) R(0, y, CW, 1, '#332c4a');
  for (let x = 0; x < CW; x += 48) R(x, 0, 1, CH, '#302948');
  // hazard stripes along edges
  for (let x = 0; x < CW; x += 16) { R(x, CH - 6, 8, 6, '#ffd23f'); R(x + 8, CH - 6, 8, 6, '#1a1020'); }
  // belts
  const pts = P.pts;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const x0 = Math.min(a.x, b.x) - 9, y0 = Math.min(a.y, b.y) - 4, w = Math.abs(b.x - a.x) + 18, h = Math.abs(b.y - a.y) + 10;
    R(x0, y0, w, h, '#120c1c'); R(x0 + 2, y0 + 2, w - 4, h - 4, '#4a4458');
    // moving rollers
    const off = (t * BELT_V * spd()) % 12;
    if (a.y === b.y) { const dir = b.x > a.x ? 1 : -1; for (let x = 0; x < w - 6; x += 12) R(x0 + 3 + ((x + (dir > 0 ? off : 12 - off)) % (w - 6)), y0 + 3, 2, h - 6, '#6a6478'); }
    else for (let y = 0; y < h - 6; y += 12) R(x0 + 3, y0 + 3 + ((y + off) % (h - 6)), w - 6, 2, '#6a6478');
  }
  // supplier truck (start)
  const sy = P.ys[0] + 40;
  OB(2, sy - 34, 34, 22, '#e8e0d0'); OB(2, sy - 22, 14, 10, '#3b8fe0'); circ(10, sy - 10, 4, '#222'); circ(28, sy - 10, 4, '#222');
  txt(L.icon, 19, sy - 26, 12);
  // warehouse (end)
  const wh = P.wh, full = f.stock >= capOf();
  const wx = clamp(wh.x - 26, 4, CW - 56);
  OB(wx, wh.y - 64, 52, 46, full ? '#7a1420' : '#5a4a3a'); R(wx, wh.y - 64, 52, 8, full ? '#e8413b' : '#8a6a4a');
  for (let k = 0; k < Math.min(f.stock, 12); k++) drawLook(L.steps[L.steps.length - 1].look, wx + 9 + (k % 4) * 11, wh.y - 24 - Math.floor(k / 4) * 12, t);
  txt(f.stock + '/' + capOf(), wx + 26, wh.y - 72, 10, full ? '#ff6b62' : '#ffd23f');
  // player character near warehouse
  const spr = CHSPR[SV.char] || CHSPR.boy; const px = wx > 180 ? wx - 30 : wx + 60; cx.drawImage(spr, px, wh.y - 52 + (Math.sin(t * 4) > 0 ? -1 : 0), 32, 44);
  // machines
  const neck = bottleneck(f);
  P.slots.forEach((sl, i) => {
    const m = f.mach[i], st = L.steps[i], work = !!(m.it && !m.out);
    drawMachine(st.m, sl.x, sl.y, work, t, f.lv[i]);
    // label plate
    const lx = sl.x, ly = sl.y + 58;
    R(lx - 52, ly - 8, 104, 16, '#000a');
    txt((i + 1) + '. ' + st.s, lx, ly, st.s.length > 18 ? 9 : 10, '#fff');
    // progress bar
    R(lx - 30, sl.y - 58, 60, 6, '#120c1c'); R(lx - 29, sl.y - 57, 58 * (m.it ? clamp(m.t / stepTime(f, i), 0, 1) : 0), 4, m.out ? '#e8413b' : '#7ccf4a');
    // level stars
    if (f.lv[i]) txt('Lv' + (f.lv[i] + 1), lx + 44, sl.y - 55, 9, '#ffd23f');
    if (i === neck && (Math.floor(t * 3) % 2)) txt('! JAM', lx - 44, sl.y - 55, 10, '#ff6b62');
    if (G.upMode) { const c = upCost(f, i), ok = G.money >= c; R(lx - 40, sl.y - 22, 80, 26, ok ? '#ffd23fee' : '#555e'); txt('⬆ ' + fmt(c), lx, sl.y - 9, 13, ok ? '#1a1020' : '#bbb'); }
  });
  // items
  f.items.forEach(it => { const p = P.at(it.s); const look = it.stage < 0 ? rawLook(L) : L.steps[it.stage].look; drawLook(look, p.x, p.y + 2, t); });
  // particles / floating text
  parts.forEach(p => { R(p.x, p.y, p.s, p.s, p.col); });
  fx.forEach(e => { txt(e.s, e.x, e.y - e.t * 30, 11, e.col, 'center'); });
  if (full && Math.floor(t * 2) % 2) txt('WAREHOUSE FULL · SELL!', CW / 2, CH - 18, 14, '#ff6b62');
}
function stepFx(dt) {
  parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter(p => p.t < p.life);
  if (parts.length > 120) parts.splice(0, parts.length - 120);
  fx.forEach(e => { e.t += dt; }); fx = fx.filter(e => e.t < 1.2);
}

/* tap on canvas */
cv.addEventListener('pointerdown', e => {
  if (!G || G.paused || G.ended || mzBlock) return;
  audio();
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CW, y = (e.clientY - r.top) / r.height * CH;
  const f = G.fac[G.cur]; if (!f) return; const P = layout(f), L = LINE[f.id];
  let hit = -1, bd = 1e9; P.slots.forEach((sl, i) => { const d = Math.abs(x - sl.x) + Math.abs(y - sl.y); if (d < bd && Math.abs(x - sl.x) < 62 && Math.abs(y - sl.y) < 70) { bd = d; hit = i; } });
  if (hit < 0) return;
  if (G.upMode) { buyUpgrade(f, hit); return; }
  const m = f.mach[hit];
  G.taps++; G.lastTap = G.tPlay;
  if (m.it && !m.out) { m.t += stepTime(f, hit) * 0.22; m.shake = 1; puff(P.slots[hit].x, P.slots[hit].y - 30, '#ffd23f', 3, -50); SFX.tap(); addFx(P.slots[hit].x + rnd(-20, 20), P.slots[hit].y - 40, 'FASTER!', '#ffd23f'); }
  else SFX.press();
  showFact(L, hit);
});
let factT = 0;
function showFact(L, i) {
  const s = L.steps[i];
  $('fact').innerHTML = '<b>Step ' + (i + 1) + ' · ' + esc(s.s) + '</b> — ' + esc(s.f) + '<span class="ar">' + esc(s.ar) + '</span>';
  $('fact').classList.remove('hidden'); factT = 3.2;
}
function buyUpgrade(f, i) {
  const c = upCost(f, i);
  if (G.money < c) { SFX.bad(); say('broke', false, 2.5); return; }
  G.money -= c; f.lv[i]++; SFX.build(); const P = layout(f); puff(P.slots[i].x, P.slots[i].y, '#ffd23f', 12, -60);
  addFx(P.slots[i].x, P.slots[i].y - 50, 'LEVEL ' + (f.lv[i] + 1) + '!', '#7ccf4a');
  G.flags.upgraded = true; if (!G.flags.upSaid) { G.flags.upSaid = true; say('upg', false, 3); }
  updHUD();
}

/* ---------------- city ---------------- */
const PLOTS = {rush: 4, inf: 8};
function bldIcon(L) {
  const c = document.createElement('canvas'); c.width = 60; c.height = 36; const x = c.getContext('2d');
  x.fillStyle = '#120c1c'; x.fillRect(4, 10, 52, 26); x.fillStyle = '#8a8aa0'; x.fillRect(6, 12, 48, 22);
  x.fillStyle = '#120c1c'; x.fillRect(40, 0, 10, 14); x.fillStyle = '#c04040'; x.fillRect(42, 2, 6, 10);
  x.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) x.fillRect(9 + i * 9, 17, 6, 5);
  x.fillStyle = '#3a3258'; x.fillRect(22, 24, 14, 10);
  return c;
}
function renderCity() {
  const n = PLOTS[G.mode];
  let h = '<h3>Shuaiba Industrial Area</h3><span class="ar">منطقة الشعيبة الصناعية</span><div class="plots">';
  for (let i = 0; i < n; i++) {
    const id = G.order[i];
    if (id) { const f = G.fac[id], L = LINE[id], full = f.stock >= capOf(); const lv = Math.round(f.lv.reduce((a, b) => a + b, 0) / f.lv.length * 10) / 10 + 1;
      h += '<button class="plot built" data-f="' + id + '"><span class="lv">Lv ' + lv + '</span><span class="stk' + (full ? ' full' : '') + '">📦 ' + f.stock + '/' + capOf() + '</span><canvas data-ic="' + id + '"></canvas><span class="pn">' + L.icon + ' ' + esc(L.n) + '</span><span class="ps">' + esc(L.waste) + ' → ' + esc(L.out) + '</span></button>'; }
    else h += '<button class="plot empty" data-b="1"><b>+</b><span>BUILD</span><span class="ar">ابنِ مصنع</span></button>';
  }
  h += '</div>';
  $('city').innerHTML = h;
  $('city').querySelectorAll('canvas[data-ic]').forEach(c => { const s = bldIcon(LINE[c.dataset.ic]); c.width = 60; c.height = 36; c.getContext('2d').drawImage(s, 0, 0); });
}
$('city').addEventListener('click', e => {
  if (!G || mzBlock) return; audio();
  const b = e.target.closest('.plot'); if (!b) return;
  SFX.press();
  if (b.dataset.f) enterFactory(b.dataset.f); else openBuild();
});
function openBuild() {
  const rows = T.LINES.filter(L => !G.fac[L.id]).sort((a, b) => a.cost - b.cost);
  $('bl').innerHTML = rows.map(L => {
    const lockT = G.tut >= 0 && G.tut < 3 && L.id !== 'pectin';
    const ok = G.money >= L.cost && !lockT;
    const buyers = T.BUYERS.filter(b => b.buys[L.id]).map(b => b.n).slice(0, 3).join(', ');
    return '<div class="bc' + (lockT ? ' lock' : '') + '" data-l="' + L.id + '"><span class="ic">' + L.icon + '</span><div><b>' + esc(L.n) + ' <span class="ar">' + esc(L.ar) + '</span></b><small class="flow">' + esc(L.waste) + ' (' + esc(L.from) + ') → ' + esc(L.out) + '</small><small>' + esc(L.blurb) + '</small><small>Sells ~' + fmt(L.price) + ' KD / ' + esc(L.unit) + ' · gate fee +' + L.gate + ' KD · buyers: ' + esc(buyers) + '</small></div><button class="btn' + (ok ? ' big' : '') + '" data-build="' + L.id + '"' + (ok ? '' : ' disabled') + '>' + fmt(L.cost) + '<br>KD</button></div>';
  }).join('') || '<p class="empty-m">You built everything. Tycoon behaviour.</p>';
  $('sh-build').classList.remove('hidden'); mzPos();
  tutEvent('buildOpen');
}
$('bl').addEventListener('click', e => {
  const b = e.target.closest('[data-build]'); if (!b || b.disabled) return;
  const L = LINE[b.dataset.build]; if (G.money < L.cost) return;
  if (G.order.length >= PLOTS[G.mode]) { toast('', 'No empty plot left.'); return; }
  G.money -= L.cost; G.fac[L.id] = newFactory(L.id); G.order.push(L.id);
  SFX.build(); $('sh-build').classList.add('hidden'); mzPos();
  toast('FACTORY BUILT', L.n + ' · ' + L.ar, 'gta');
  updHUD(); enterFactory(L.id); tutEvent('built');
});

/* ---------------- views ---------------- */
function enterFactory(id) {
  G.view = 'fac'; G.cur = id; G.upMode = false;
  $('city').classList.add('hidden'); $('fac').classList.remove('hidden');
  const L = LINE[id];
  $('fac-n').textContent = L.icon + ' ' + L.n + ' · ' + L.ar;
  $('fac-s').textContent = L.waste + ' → ' + L.out;
  fitCanvas(); updNav();
}
function enterCity() {
  G.view = 'city'; G.upMode = false;
  $('fac').classList.add('hidden'); $('city').classList.remove('hidden');
  renderCity(); updNav();
}
function updNav() {
  $('nb-city').classList.toggle('on', G.view === 'city');
  $('nb-up').classList.toggle('on', G.upMode);
  $('nb-up').disabled = G.view !== 'fac';
}
$('nb-city').onclick = () => { if (!G || mzBlock) return; audio(); SFX.press(); if (G.view === 'city' && G.order.length) enterFactory(G.order[G.order.length - 1]); else enterCity(); tutEvent('city'); };
$('nb-up').onclick = () => { if (!G || mzBlock || G.view !== 'fac') return; SFX.press(); G.upMode = !G.upMode; updNav(); if (G.upMode) toast('UPGRADE MODE', 'Tap a machine to upgrade it. Fix the JAM first.'); tutEvent('upMode'); };
$('nb-mkt').onclick = () => { if (!G || mzBlock) return; audio(); SFX.press(); openMarket(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.sheet').classList.add('hidden'); mzPos(); SFX.press(); tutEvent('close'); });

/* ---------------- market ---------------- */
let mkSel = null;
function openMarket() {
  const have = G.order.filter(id => G.fac[id]);
  if (!mkSel || !G.fac[mkSel]) mkSel = have.slice().sort((a, b) => G.fac[b].stock - G.fac[a].stock)[0] || null;
  renderMarket();
  $('sh-mkt').classList.remove('hidden'); mzPos();
  tutEvent('mktOpen');
}
function renderMarket() {
  const have = G.order;
  $('mk-tabs').innerHTML = have.map(id => '<button data-t="' + id + '" class="' + (id === mkSel ? 'on' : '') + '">' + LINE[id].icon + ' ' + esc(LINE[id].out) + (G.fac[id].stock ? '<em>' + G.fac[id].stock + '</em>' : '') + '</button>').join('');
  if (!mkSel) { $('mk').innerHTML = '<p class="empty-m">Build a factory first. You can’t sell vibes.</p>'; return; }
  const L = LINE[mkSel], f = G.fac[mkSel], n = f.stock;
  let h = '<p class="mk-info">' + L.icon + ' <b>' + esc(L.out) + '</b> · in stock: <b>' + n + '</b> × ' + esc(L.unit) + (G.ev && G.ev.fx.price && G.ev.fx.price[mkSel] ? ' · 🔥 ' + esc(G.ev.t) : '') + '</p>';
  T.BUYERS.filter(b => b.buys[mkSel]).sort((a, b) => priceOf(mkSel, b.id) - priceOf(mkSel, a.id)).forEach(b => {
    const p = priceOf(mkSel, b.id), base = L.price, cls = p > base * 1.03 ? 'up' : p < base * 0.97 ? 'dn' : '';
    const cd = (G.hagCd[b.id] || 0) > G.tPlay;
    h += '<div class="by"><span class="pic" style="background:' + b.bg + '">' + picHTML(b) + '</span><div><b>' + esc(b.n) + '</b> <span class="ar">' + esc(b.ar) + '</span><div class="w">' + esc(b.where) + '</div><div class="pr ' + cls + '">' + fmt(p) + ' KD / ' + esc(L.unit) + (cls === 'up' ? ' ▲' : cls === 'dn' ? ' ▼' : '') + '</div></div>' +
      '<div class="acts"><button class="btn big" data-sell="' + b.id + '"' + (n ? '' : ' disabled') + '>SELL ' + n + ' = ' + fmt(p * n) + ' KD</button><button class="btn" data-hag="' + b.id + '"' + (n && !cd ? '' : ' disabled') + '>🤝 HAGGLE' + (cd ? ' (wait)' : '') + '</button></div></div>';
  });
  $('mk').innerHTML = h;
}
$('mk-tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; mkSel = b.dataset.t; SFX.press(); renderMarket(); });
$('mk').addEventListener('click', e => {
  const s = e.target.closest('[data-sell]'), hg = e.target.closest('[data-hag]');
  if (s && !s.disabled) sell(mkSel, s.dataset.sell, 1);
  if (hg && !hg.disabled) haggle(mkSel, hg.dataset.hag);
});
function sell(lineId, buyerId, bonus) {
  const f = G.fac[lineId], n = f.stock; if (!n) return 0;
  const p = Math.round(priceOf(lineId, buyerId) * bonus), total = p * n;
  G.money += total; G.earned += total; f.earned += total; G.salesN += n; f.stock = 0;
  G.dyn[buyerId] = Math.max(0.6, G.dyn[buyerId] - 0.025 * n);
  SFX.cash(); toast('SOLD to ' + BUY[buyerId].n, n + ' × ' + fmt(p) + ' = +' + fmt(total) + ' KD');
  flashDelta(total); updHUD(); renderMarket(); tutEvent('sold');
  return total;
}
const HAG_YES = [['Deal. But the karak is on you.', 'تم. بس الكرك عليك.'], ['Fine, fine. Yalla.', 'خلاص خلاص، يلا.'], ['You bargain like my mom at the Friday market.', 'تفاوض مثل أمي بسوق الجمعة.'], ['Okay. Don’t tell the other buyers.', 'أوكي، بس لا تقول لأحد.']];
const HAG_NO = [['Habibi, this is not Souq Mubarakiya.', 'حبيبي هذا مو سوق المباركية.'], ['No. Say hi to your manager.', 'لا. وسلّم على مديرك.'], ['We’ll call you. (They will not call you.)', 'بنتصل فيك. (ما راح يتصلون)'], ['That price? Even Khalas isn’t that expensive.', 'هالسعر؟ حتى خلاص مو بهالغلا.']];
function haggle(lineId, buyerId) {
  const b = BUY[buyerId], win = Math.random() < 0.58;
  $('hg-pic').innerHTML = picHTML(b); $('hg-pic').style.background = b.bg;
  $('hg-n').textContent = b.n + ' · ' + b.ar; $('hg-w').textContent = b.where;
  $('hg-t').textContent = '“' + b.line + '”';
  const r = $('hg-r');
  if (win) { const y = pick(HAG_YES), got = sell(lineId, buyerId, 1.2); r.className = 'hg-r ok'; r.textContent = y[0] + '\n' + y[1] + '\n+20% · +' + fmt(got) + ' KD'; setTimeout(() => say('hagOk', false, 3), 400); }
  else { const y = pick(HAG_NO); G.dyn[buyerId] = Math.max(0.6, G.dyn[buyerId] - 0.1); G.hagCd[buyerId] = G.tPlay + 8 / (G.mode === 'rush' ? 2 : 1); r.className = 'hg-r no'; r.textContent = y[0] + '\n' + y[1] + '\nPrice −10% for a bit.'; SFX.bad(); setTimeout(() => say('hagNo', false, 3), 400); }
  $('haggle').classList.remove('hidden'); renderMarket();
}
$('hg-ok').onclick = () => { $('haggle').classList.add('hidden'); SFX.press(); };

/* ---------------- HUD ---------------- */
let deltaT = 0;
function flashDelta(n) { $('h-delta').textContent = '+' + fmt(n); deltaT = 1.2; }
function updHUD() {
  $('h-kd').textContent = fmt(G.money);
  const st = totalStock(); $('nb-stock').textContent = st;
  const full = G.order.some(id => G.fac[id].stock >= capOf());
  $('nb-stock').classList.toggle('full', full);
  if (G.mode === 'rush') { $('h-time').textContent = Math.ceil(G.time); $('h-time').classList.toggle('low', G.time <= 10); }
  else $('h-time').textContent = '∞';
  $('h-mid').innerHTML = G.ev ? '🔥 <b>' + esc(G.ev.t) + '</b><br>' + esc(G.ev.ar) : 'Revenue <b>' + fmt(G.earned) + '</b> KD<br>' + G.order.length + ' factor' + (G.order.length === 1 ? 'y' : 'ies');
}

/* ---------------- mascot ---------------- */
let mzBlock = false, mzT = 0, mzCb = null;
function say(key, block = false, dur = 5, pose = 'talk', cb = null) {
  const l = T.TALK[key] || [key, ''];
  $('mz-en').innerHTML = l[0]; $('mz-ar').textContent = l[1] ? l[1].replace(/<[^>]+>/g, '') : '';
  $('mz-img').src = 'img/khalas_' + pose + '.png';
  $('mz').classList.remove('hidden'); $('mz').classList.toggle('go', !block); mzPos();
  mzBlock = block; mzCb = cb; mzT = block ? 0 : dur;
  $('dim').classList.toggle('hidden', !block);
  for (let i = 0; i < 4; i++) setTimeout(SFX.talk, i * 60);
}
function mzPos() { $('mz').classList.toggle('top', !$('sh-mkt').classList.contains('hidden') || !$('sh-build').classList.contains('hidden')); }
function hideMz() { $('mz').classList.add('hidden'); $('dim').classList.add('hidden'); mzBlock = false; }
$('mz-ok').onclick = () => { if (!mzBlock) return; SFX.press(); hideMz(); const cb = mzCb; mzCb = null; cb && cb(); };
let arrowTgt = null;
function pointAt(t) { arrowTgt = t; $('arrow').classList.toggle('hidden', !t); document.querySelectorAll('.pulse-t').forEach(e => e.classList.remove('pulse-t')); if (t && t.nodeType) t.classList.add('pulse-t'); placeArrow(); }
function placeArrow() {
  if (!arrowTgt) return;
  let x, y;
  if (arrowTgt.nodeType) { if (!arrowTgt.isConnected || !arrowTgt.offsetParent) { $('arrow').classList.add('hidden'); return; } const r = arrowTgt.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top - 2; }
  else { const r = cv.getBoundingClientRect(); x = r.left + arrowTgt.x / CW * r.width; y = r.top + arrowTgt.y / CH * r.height; }
  $('arrow').classList.remove('hidden'); $('arrow').style.left = x + 'px'; $('arrow').style.top = y + 'px';
}

/* ---------------- tutorial (Rush) ---------------- */
function tutEvent(ev) {
  if (!G || G.tut < 0) return;
  const tt = G.tut;
  if (tt === 1 && ev === 'buildOpen') { G.tut = 2; say('pick', false, 99, 'point'); setTimeout(() => pointAt(document.querySelector('[data-build="pectin"]')), 50); }
  else if (tt === 2 && ev === 'built') { G.tut = 3; pointAt(null); say('line', true, 0, 'cool', () => { G.tut = 4; G.tutT = 0; say('tap', false, 7, 'point'); const f = G.fac.pectin; if (f) { const sl = layout(f).slots[0]; pointAt({x: sl.x, y: sl.y - 50}); } }); }
  else if (tt === 2 && ev === 'close') { G.tut = 1; say('plot', false, 99, 'point'); setTimeout(() => pointAt(document.querySelector('.plot.empty')), 50); }
  else if (tt === 5 && ev === 'upMode' && G.upMode) { const f = G.fac[G.cur], n = f ? bottleneck(f) : -1; if (f && n >= 0) { const sl = layout(f).slots[n]; pointAt({x: sl.x, y: sl.y - 22}); } else pointAt(null); }
  else if (tt === 6 && ev === 'mktOpen') { pointAt(document.querySelector('[data-sell]')); }
  else if (tt === 6 && ev === 'sold') { G.tut = 7; pointAt(null); setTimeout(() => { if (G && !$('sh-mkt').classList.contains('hidden')) { say('haggle', false, 6, 'cool'); } }, 600); }
}
function tutTick(dt) {
  if (G.tut < 0) return;
  G.tutT += dt;
  const f = G.fac.pectin || G.fac[G.order[0]];
  if (G.tut === 4 && (G.taps >= 4 || G.tutT > 9)) { G.tut = 5; G.tutT = 0; }
  if (G.tut === 5 && f) {
    const n = bottleneck(f);
    if (!G.flags.neckSaid && (n >= 0 || G.tutT > 8) && G.view === 'fac') { G.flags.neckSaid = true; say('neck', false, 8, 'point'); pointAt($('nb-up')); }
    if (G.flags.upgraded || G.tutT > 18) { G.tut = 6; G.tutT = 0; G.upMode = false; updNav(); pointAt(null); }
  }
  if (G.tut === 6 && totalStock() >= 3 && !G.flags.sellSaid) { G.flags.sellSaid = true; say('sell', false, 8, 'point'); if ($('sh-mkt').classList.contains('hidden')) pointAt($('nb-mkt')); }
  if (G.tut >= 6 && !G.flags.secondSaid && G.order.length === 1 && G.money >= 6000 && $('sh-mkt').classList.contains('hidden')) { G.flags.secondSaid = true; G.tut = 8; say('second', false, 7, 'yay'); pointAt($('nb-city')); setTimeout(() => { if (arrowTgt === $('nb-city')) pointAt(null); }, 7000); }
}

/* ---------------- loop ---------------- */
let raf = 0, last = 0, clock = 0, idleSaid = 0, saveT = 0;
function loop(ts) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (!G || G.paused || G.ended) return;
  update(dt);
}
function update(dt) {
  clock += dt;
  const frozen = mzBlock || (G.mode === 'rush' && G.tut >= 0 && G.tut < 4);
  if (!frozen) {
    G.tPlay += dt;
    G.order.forEach(id => simFactory(G.fac[id], dt));
    T.BUYERS.forEach(b => { G.dyn[b.id] = Math.min(1, G.dyn[b.id] + dt * 0.01 * spd()); });
    if (G.mode === 'rush') {
      G.time -= dt;
      if (G.time <= 10 && !G.flags.tenSaid) { G.flags.tenSaid = true; say('ten', false, 6, 'yay'); }
      if (G.time <= 0) { G.time = 0; endRush(); return; }
      tutTick(dt);
    } else {
      G.evT -= dt;
      if (G.evT <= 0) { if (G.ev) { G.ev = null; G.evT = rnd(60, 110); } else { G.ev = pick(T.EVENTS); G.evT = 45; toast('EVENT · ' + G.ev.t, G.ev.d); } }
      saveT += dt; if (saveT > 5) { saveT = 0; saveEmpire(); }
    }
    // idle jab
    if (G.order.length && G.tPlay - G.lastTap > 16 && G.tPlay - idleSaid > 30 && G.view === 'fac' && $('mz').classList.contains('hidden')) { idleSaid = G.tPlay; say('idle', false, 5, 'talk'); }
    // full warehouse jab
    if (G.order.some(id => G.fac[id].stock >= capOf()) && !G.flags.fullSaid && $('mz').classList.contains('hidden')) { G.flags.fullSaid = true; say('full', false, 5, 'point'); pointAt($('nb-mkt')); setTimeout(() => { if (arrowTgt === $('nb-mkt')) pointAt(null); }, 5000); }
  }
  if (mzT > 0) { mzT -= dt; if (mzT <= 0 && !mzBlock) hideMz(); }
  if (factT > 0) { factT -= dt; if (factT <= 0) $('fact').classList.add('hidden'); }
  if (deltaT > 0) { deltaT -= dt; if (deltaT <= 0) $('h-delta').textContent = ''; }
  stepFx(dt);
  if (G.view === 'fac') renderFactory(clock);
  if (Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) { updHUD(); if (G.view === 'city') updCityBadges(); if (!$('sh-mkt').classList.contains('hidden')) updMarketLive(); }
  placeArrow();
}
function updCityBadges() { document.querySelectorAll('.plot.built').forEach(p => { const f = G.fac[p.dataset.f]; if (!f) return; const s = p.querySelector('.stk'); s.textContent = '📦 ' + f.stock + '/' + capOf(); s.classList.toggle('full', f.stock >= capOf()); }); }
let mkLast = '';
function updMarketLive() { const sig = mkSel ? G.fac[mkSel].stock + '|' + Math.round(G.tPlay / 3) : ''; if (sig !== mkLast) { mkLast = sig; renderMarket(); } }

/* ---------------- start / end ---------------- */
function resetUI() {
  ['sh-build', 'sh-mkt', 'haggle', 'pause'].forEach(id => $(id).classList.add('hidden'));
  hideMz(); pointAt(null); $('fact').classList.add('hidden'); fx = []; parts = [];
}
function startRush() {
  newGame('rush'); resetUI(); show('s-play'); enterCity(); updHUD();
  musicOn();
  G.tut = 0;
  say('hi', true, 0, 'cool', () => { G.tut = 1; say('plot', false, 99, 'point'); pointAt(document.querySelector('.plot.empty')); });
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function startEmpire() {
  loadEmpire(); resetUI(); show('s-play');
  if (G.order.length) enterFactory(G.order[0]); else { enterCity(); }
  updHUD(); musicOn();
  if (!SV.emp) say(['Welcome to EMPIRE. Normal speed, no timer, 8 plots. Everything saves on this phone. Go build an empire. Or a small kingdom. I’m not picky.', 'أهلاً بالإمبراطورية. بدون وقت، ٨ أراضي، وكل شي ينحفظ بتليفونك. يلا ابنِ إمبراطورية… أو حتى مشيخة صغيرة.'], true, 0, 'yay');
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function endRush() {
  G.ended = true; musicOff(); SFX.end(); resetUI();
  const score = Math.round(G.earned);
  SV.runs++; const first = !SV.rushDone; SV.rushDone = true; SV.bestRush = Math.max(SV.bestRush, score); save();
  $('r-mode').textContent = 'RUSH 90 · RESULTS';
  $('r-name').textContent = SV.name;
  $('r-score').textContent = fmt(score);
  const title = score >= 30000 ? 'Bio-Refinery Baron' : score >= 18000 ? 'Waste Wizard' : score >= 9000 ? 'Junior Tycoon' : score >= 3000 ? 'Peel Collector' : 'Intern (unpaid)';
  $('r-title').textContent = title;
  $('r-img').src = score >= 9000 ? 'img/khalas_yay.png' : 'img/khalas_cool.png';
  $('r-stats').innerHTML = '<div><b>' + G.made + '</b><span>batches made</span></div><div><b>' + G.order.length + '</b><span>factories</span></div><div><b>' + fmt(G.money) + '</b><span>KD in hand</span></div>';
  $('r-unlock').classList.toggle('hidden', !first);
  $('r-net').textContent = (score >= SV.bestRush && SV.runs > 1 ? 'NEW RECORD · ' : 'Best: ' + fmt(SV.bestRush) + ' · ') + T.TALK[score >= 9000 ? 'rich' : 'poor'][0];
  setTimeout(() => show('s-res'), 700);
  submit({mode: 'rush', score, sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: score}, $('r-net'));
}
function submit(r, out) {
  const url = location.search.includes('debug') ? '' : window.BR_API;
  if (!url) { if (out) out.textContent += ' · (offline)'; return; }
  const body = JSON.stringify(Object.assign({name: SV.name, char: SV.char, device: SV.device}, r));
  if (out) out.textContent += ' · sending…';
  fetch(url, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body})
    .then(() => { if (out) out.textContent = out.textContent.replace(' · sending…', ' · score sent to the board ✓'); })
    .catch(() => { if (out) out.textContent = out.textContent.replace(' · sending…', ' · could not send (no internet?)'); });
}

/* ---------------- pause ---------------- */
function pause(on) {
  if (!G || G.ended) return;
  G.paused = on; $('pause').classList.toggle('hidden', !on);
  $('b-post').classList.toggle('hidden', G.mode !== 'inf'); $('post-r').textContent = '';
  if (on) { musicOff(); saveEmpire(); } else { musicOn(); last = performance.now(); }
}
$('b-pause').onclick = () => pause(true);
$('b-resume').onclick = () => pause(false);
$('b-post').onclick = () => { if (!G || G.mode !== 'inf') return; saveEmpire(); $('post-r').textContent = 'Revenue ' + fmt(G.earned) + ' KD'; submit({mode: 'inf', score: Math.round(G.earned), sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: Math.round(G.money)}, $('post-r')); SV.empPosted = Math.round(G.earned); save(); };
$('b-quit').onclick = () => {
  if (G && G.mode === 'inf') { saveEmpire(); if (Math.round(G.earned) > (SV.empPosted || 0) + 1000) { submit({mode: 'inf', score: Math.round(G.earned), sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: Math.round(G.money)}); SV.empPosted = Math.round(G.earned); save(); } }
  G.paused = false; $('pause').classList.add('hidden'); cancelAnimationFrame(raf); musicOff(); G = null; renderMenu();
};
document.addEventListener('visibilitychange', () => { if (document.hidden && !location.search.includes('debug') && G && !G.ended && cur === 's-play') pause(true); });

/* ---------------- menus ---------------- */
function renderMenu() {
  drawTo($('me-cv'), CHSPR[SV.char] || CHSPR.boy);
  $('me-n').textContent = SV.name;
  $('me-r').textContent = SV.rushDone ? 'Tycoon licence: ✓' : 'Tycoon licence: pending';
  $('rush-best').textContent = SV.bestRush ? 'Best: ' + fmt(SV.bestRush) + ' KD' : '';
  $('b-inf').disabled = !SV.rushDone;
  $('inf-sub').textContent = SV.rushDone ? 'No timer · 8 factories · saves on this phone' : 'Finish Rush 90 to unlock';
  $('inf-best').textContent = SV.emp ? 'Cash ' + fmt(SV.emp.money) + ' KD · ' + SV.emp.order.length + ' factories' : '';
  $('b-snd').textContent = 'SOUND: ' + (SV.muted ? 'OFF' : 'ON');
  show('s-menu');
}
function renderCreate() {
  SV.char = 'boy';
  $('chars').innerHTML = '<div class="hero"><canvas></canvas></div>';
  drawTo($('chars').querySelector('canvas'), CHSPR.boy);
  $('nm').value = SV.name; $('nm-err').textContent = '';
  show('s-create');
}
$('chars').addEventListener('click', e => { const b = e.target.closest('.ch'); if (!b) return; SV.char = b.dataset.k; SFX.press(); renderCreate(); });
$('b-create').onclick = () => {
  const n = $('nm').value.trim().replace(/\s+/g, ' ');
  if (n.length < 2) { $('nm-err').textContent = 'Name needs at least 2 letters.'; return; }
  SV.name = n.slice(0, 16); save(); SFX.press(); renderMenu();
};
$('nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('b-create').click(); });
$('b-start').onclick = () => { audio(); SFX.press(); if (!SV.name) renderCreate(); else renderMenu(); };
$('b-edit').onclick = () => { SFX.press(); renderCreate(); };
$('b-rush').onclick = () => { audio(); SFX.press(); startRush(); };
$('b-inf').onclick = () => { if (!SV.rushDone) return; audio(); SFX.press(); startEmpire(); };
$('b-snd').onclick = () => { SV.muted = !SV.muted; save(); if (master) master.gain.value = SV.muted ? 0 : 0.5; renderMenu(); };
$('b-games').onclick = () => { SFX.press(); renderGames('s-menu'); };
$('b-r-games').onclick = () => { SFX.press(); renderGames('s-res'); };
$('b-r-again').onclick = () => { SFX.press(); startRush(); };
$('b-r-inf').onclick = () => { SFX.press(); startEmpire(); };
$('b-r-menu').onclick = () => { SFX.press(); G = null; renderMenu(); };
let gamesBack = 's-menu';
$('b-g-back').onclick = () => { SFX.press(); if (gamesBack === 's-menu') renderMenu(); else show(gamesBack); };
function renderGames(from) {
  gamesBack = from;
  $('games').innerHTML = BR.GAMES.map(g => {
    const soon = !g.url, tag = soon ? 'div' : 'a';
    return '<' + tag + ' class="gm' + (soon ? ' soon' : '') + '"' + (soon ? '' : ' href="' + esc(g.url) + '" target="_blank" rel="noopener"') + '><span class="tg">' + esc(g.tag) + '</span><img src="' + esc(g.img) + '" alt="" loading="lazy"><div><b>' + esc(g.n) + '</b><span class="ar">' + esc(g.ar) + '</span><p>' + esc(g.d) + '</p></div></' + tag + '>';
  }).join('');
  show('s-games');
}
$('b-r-inf').classList.toggle('hidden', false);
$('tip').textContent = pick(T.TIPS);

/* debug hook for testing */
if (location.search.includes('debug')) window.__brt = {get G() { return G; }, get AT() { return arrowTgt; }, pointAt, update, startRush, startEmpire, SV, sell, tutEvent, LINE, layout, endRush};
