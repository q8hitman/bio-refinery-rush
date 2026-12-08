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
const DEF = {name: '', char: 'boy', rushDone: false, bestRush: 0, runs: 0, muted: false, music: true, lang: 'ar', explain: true, big: false, labels: true, factMin: false, device: '', emp: null, empBest: 0, empPosted: 0};
let SV;
try { SV = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { SV = Object.assign({}, DEF); }
if (!SV.device) SV.device = Math.random().toString(36).slice(2, 10);
// carry name/character over from the earlier sorting game, if any
try { const old = JSON.parse(localStorage.getItem('brr_save_v1') || 'null'); if (old && !SV.name && old.name) { SV.name = old.name; SV.char = old.char || 'boy'; } } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) {} };
/* ---------------- language ---------------- */
const AR = () => SV.lang !== 'en';
const tr = (en, ar) => AR() ? ar : en;
const tl = a => Array.isArray(a) ? (AR() ? a[1] : a[0]) : a;   // pick from [en, ar]
const nAr = n => AR() ? String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
const KDs = () => tr('KD', 'د.ك');
const AW = () => AR() ? ' ← ' : ' → ';
function applyLang() {
  document.body.classList.toggle('lang-ar', AR()); document.body.classList.toggle('lang-en', !AR());
  document.body.classList.toggle('big', !!SV.big);
  document.documentElement.lang = AR() ? 'ar' : 'en'; document.documentElement.dir = AR() ? 'rtl' : 'ltr';
  const nm = document.getElementById('nm'); if (nm) nm.placeholder = tr('Type your name', 'اكتب اسمك');
}
applyLang();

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

/* material look at every stage: k=0 raw waste, k=i+1 = output of step i */
const MATIMG = {}; T.LINES.forEach(L => { MATIMG[L.id] = []; for (let k = 0; k <= L.steps.length; k++) { const i = new Image(); i.onload = () => { MATIMG[L.id][k] = i; }; i.src = 'img/mat_' + L.id + '_' + k + '.png'; } });
const matSrc = (L, k) => 'img/mat_' + L.id + '_' + k + '.png';
const matName = (L, k) => tl(T.MAT[L.id][k]);
const matImg = (L, k, cls) => '<img class="' + (cls || 'mi') + '" src="' + matSrc(L, k) + '" alt="" onerror="this.remove()">';
const BIMG = {}; [].forEach(b => { const i = new Image(); i.onload = () => { BIMG[b.id] = true; }; i.src = 'img/b_' + b.id + '.png'; });
const LOGO = {kdd: 'img/logo_kdd.png', mills: 'img/logo_mills.svg'};   // real companies' own logos (from their official sites)
const picHTML = b => LOGO[b.id] ? '<img class="rlogo" src="' + LOGO[b.id] + '" alt="">' : BIMG[b.id] ? '<img src="img/b_' + b.id + '.png" alt="">' : b.pic;

/* ---------------- audio ---------------- */
let AC = null, master = null, musicGain = null, musicTimer = null, step = 0;
function audio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = SV.muted ? 0 : 0.5; master.connect(AC.destination); musicGain = AC.createGain(); musicGain.gain.value = SV.music ? 0.18 : 0; musicGain.connect(master); } catch (e) { AC = null; }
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
       dem: {}, hagCd: {}, ev: null, evT: 60, lastTap: 0, ended: false, paused: false, tut: mode === 'rush' ? 0 : -1, tutT: 0, taps: 0, flags: {}, lastKD: 20000,
       req: null, reqT: mode === 'rush' ? 30 : 40, reqDone: 0};
  T.BUYERS.forEach(b => { G.dem[b.id] = b.need; });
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
      if (kd > 0) { G.money += kd; G.earned += kd; setTimeout(() => toast(tr('WHILE YOU WERE AWAY', 'وانت غايب'), tr('Your factories made ' + fmt(kd) + ' KD (night shift at 30%).', 'مصانعك سوت ' + fmt(kd) + ' د.ك (شفت ليلي بـ ٣٠٪).')), 600); }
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
/* demand: each buyer wants up to b.need batches. Hungry buyer = higher price, full buyer = lower price. */
const demR = id => clamp(G.dem[id] / BUY[id].need, 0, 1);
function demLabel(id) { const r = demR(id); return r > 0.7 ? [tr('HIGH demand', 'طلب عالي'), 'hi', '🔥'] : r > 0.35 ? [tr('normal demand', 'طلب متوسط'), 'md', '🙂'] : r > 0.05 ? [tr('almost full', 'قربوا يشبعون'), 'lo', '😐'] : [tr('FULL', 'شبعانين'), 'no', '😴']; }
function priceOf(lineId, buyerId) {
  let p = LINE[lineId].price * BUY[buyerId].buys[lineId] * (0.75 + 0.5 * demR(buyerId));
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
const GAP = 30;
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
    if (it.next < n && it.s >= tgt - 0.5 && !f.mach[it.next].it) { f.mach[it.next].it = it; f.mach[it.next].t = 0; it.gone = true; if (it.tr && SV.explain && G.view === 'fac' && G.cur === f.id) showFact(L, it.next, 1); }
    // reach warehouse
    if (it.next >= n && it.s >= P.total - 0.5) {
      if (f.stock < capOf()) { f.stock++; f.made++; G.made++; it.gone = true; if (G.view === 'fac' && G.cur === f.id) { addFx(P.wh.x, P.wh.y - 20, '+1 ' + tr(L.out, L.outAr), '#ffd23f'); SFX.coin(); } if (it.tr) { f.traced = 2; if (SV.explain && G.view === 'fac' && G.cur === f.id && $('mz').classList.contains('hidden')) say('traceDone', false, 4, 'yay'); } }
      else { f.blockedT += dt; }
    }
  }
  f.items = f.items.filter(i => !i.gone);
  // supplier truck: new raw batch
  f.spawnT -= dt;
  const first = f.items.length ? Math.min(...f.items.map(i => i.s)) : Infinity;
  if (f.spawnT <= 0 && first > GAP + 4) {
    const tracer = !f.traced && SV.explain; if (tracer) f.traced = 1;
    f.items.push({s: 0, next: 0, stage: -1, id: Math.random(), tr: tracer});
    const gate = L.gate * (G.ev && G.ev.fx.gate && G.ev.fx.gate[f.id] ? G.ev.fx.gate[f.id] : 1);
    G.money += gate; G.earned += gate; f.earned += gate;
    if (G.view === 'fac' && G.cur === f.id) addFx(60, P.ys[0] - 4, tr('+' + gate + ' KD gate fee', '+' + gate + ' رسوم استلام'), '#7ccf4a');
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
  const fac = $('fac'); const w = fac.clientWidth, h = fac.clientHeight - fac.querySelector('.fac-top').offsetHeight - $('steps').offsetHeight;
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

function drawMachine(type, x, y, work, t, lvl, L, si) {
  // (x,y) = centre of machine; machine roughly 104 x 84, base at y+34
  const M = T.MACH[type], c = M.col, d = shade(c, 0.7), l = shade(c, 1.25);
  const sh = work ? Math.sin(t * 40) * (type === 'sieve' ? 2.5 : 0.8) : 0;
  cx.save(); cx.translate(Math.round(x + sh), Math.round(y));
  if (MIMG[type]) {
    const im = MIMG[type], s = Math.min(112 / im.width, 100 / im.height), w = im.width * s, h = im.height * s;
    const sq = work ? 1 + Math.sin(t * 18) * 0.025 : 1;   // squash & stretch while working
    cx.imageSmoothingEnabled = true; cx.drawImage(im, -w / 2 * (2 - sq), 34 - h * sq, w * (2 - sq), h * sq); cx.imageSmoothingEnabled = false;
    if (type === 'wash' && L) drawWashDrum(im, -w / 2 * (2 - sq), 34 - h * sq, w * (2 - sq), h * sq, work, t, L, si);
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
// see-through drum: shows THIS line's real waste tumbling in water, and the cleaned/chopped output settling
function drawWashDrum(im, x0, y0, W, H, work, t, L, si) {
  const fx = v => x0 + v / im.width * W, fy = v => y0 + v / im.height * H;
  const cxp = fx(154.5), cyp = fy(72.5), rx = 35.5 / im.width * W, ry = 58 / im.height * H;
  cx.save(); cx.beginPath(); cx.ellipse(cxp, cyp, rx, ry, 0, 0, 7); cx.clip();
  // drum interior + perforations
  R(cxp - rx, cyp - ry, rx * 2, ry * 2, '#3d4654');
  const spin = t * (work ? 2.4 : 0.35);
  for (let k = 0; k < 14; k++) { const a = spin + k * 0.9, rr = (k % 3 + 1) * rx * 0.3; R(cxp + Math.cos(a) * rr - 1, cyp + Math.sin(a) * rr * ry / rx - 1, 2, 2, '#232a35'); }
  // water (lower ~45%) with moving wave
  const wl = cyp + ry * 0.12;
  cx.fillStyle = '#5fb8dccc'; cx.beginPath(); cx.moveTo(cxp - rx, cyp + ry);
  for (let xx = -rx; xx <= rx; xx += 3) cx.lineTo(cxp + xx, wl + Math.sin(xx * 0.25 + t * (work ? 9 : 2)) * (work ? 2.2 : 1));
  cx.lineTo(cxp + rx, cyp + ry); cx.closePath(); cx.fill();
  // whole raw waste tumbling (input)
  const n = 3;
  for (let k = 0; k < n; k++) {
    const a = -spin * 1.6 + k * (Math.PI * 2 / n), px = cxp + Math.cos(a) * rx * 0.48, py = cyp + Math.sin(a) * ry * 0.42;
    cx.save(); cx.translate(px, py); cx.rotate(a * 1.3); drawMat(L, si, 0, 7, t, 15); cx.restore();
  }
  // cleaned / chopped output settling at the bottom
  for (let k = 0; k < 3; k++) { const bx = cxp + (k - 1) * rx * 0.55, by = cyp + ry * 0.78 + Math.sin(t * 3 + k) * 1.5; drawMat(L, si + 1, bx, by, t, 12); }
  // chopping blade (only for steps that chop)
  if (/chop/i.test(L.steps[si].s)) {
    const bx = cxp + rx * 0.05, by = cyp + ry * 0.5, ba = t * (work ? 14 : 0.6);
    cx.save(); cx.translate(bx, by); cx.rotate(ba);
    for (let k = 0; k < 3; k++) { cx.rotate(Math.PI * 2 / 3); cx.fillStyle = '#e6ecf2'; cx.beginPath(); cx.moveTo(0, -1.5); cx.lineTo(rx * 0.42, -3); cx.lineTo(rx * 0.42, 1); cx.lineTo(0, 1.5); cx.fill(); }
    cx.restore(); circ(bx, by, 2.5, '#7a828e');
  }
  // bubbles + splash while working
  if (work) for (let k = 0; k < 6; k++) { const bx = cxp + Math.sin(k * 7.3) * rx * 0.7, by = cyp + ry - ((t * 40 + k * 17) % (ry * 1.0)); circ(bx, by, 1.5, '#e8f8ff'); }
  // glass glare
  cx.fillStyle = '#ffffff30'; cx.beginPath(); cx.ellipse(cxp - rx * 0.35, cyp - ry * 0.45, rx * 0.18, ry * 0.3, -0.3, 0, 7); cx.fill();
  cx.restore();
}
function drawMat(L, k, x, y, t, sz) {
  const im = MATIMG[L.id] && MATIMG[L.id][k];
  if (!im) { drawLook(k === 0 ? rawLook(L) : L.steps[k - 1].look, x, y, t); return; }
  sz = sz || 28; const s = Math.min(sz / im.width, sz / im.height), w = im.width * s, h = im.height * s;
  cx.imageSmoothingEnabled = true; cx.drawImage(im, Math.round(x - w / 2), Math.round(y - h), w, h); cx.imageSmoothingEnabled = false;
}

function renderFactory(t) {
  const f = G.fac[G.cur]; if (!f) return;
  const L = LINE[f.id], P = layout(f);
  cx.setTransform(K, 0, 0, K, 0, 0); cx.imageSmoothingEnabled = false;
  // floor + wall
  // lab floor: epoxy tiles + safety lines + wall posters
  R(0, 0, CW, CH, '#aebccb');
  for (let y = 0; y < CH; y += 30) for (let x = (y / 30) % 2 ? 0 : 30; x < CW; x += 60) R(x, y, 30, 30, '#a5b3c3');
  for (let y = 0; y < CH; y += 30) R(0, y, CW, 1, '#97a6b8');
  for (let x = 0; x < CW; x += 30) R(x, 0, 1, CH, '#97a6b8');
  P.ys.forEach(y => { R(0, y + 52, CW, 2, '#e8c22a'); });
  // eyewash station + hazard sign drawn small at bottom corners
  OB(6, CH - 40, 22, 26, '#2a9a5a'); txt('🚿', 17, CH - 27, 12);
  OB(CW - 30, CH - 40, 24, 24, '#ffd23f'); txt('⚠', CW - 18, CH - 28, 14, '#1a1020');
  // labels show/hide toggle
  OB(LBT.x, LBT.y, LBT.w, LBT.h, SV.labels ? '#3b2a5a' : '#ffd23f'); txt((SV.labels ? '🙈 ' : '🏷 ') + (SV.labels ? tr('Hide names', 'إخفاء الأسماء') : tr('Show names', 'إظهار الأسماء')), LBT.x + LBT.w / 2, LBT.y + 12, 9, SV.labels ? '#fff' : '#1a1020');
  // hazard stripes along edges
  for (let x = 0; x < CW; x += 16) { R(x, CH - 6, 8, 6, '#ffd23f'); R(x + 8, CH - 6, 8, 6, '#1a1020'); }
  // belts: steel conveyor with rails, legs, rounded turns and moving flow chevrons
  const pts = P.pts, BW = 16, off = (t * BELT_V * spd()) % 18;
  const segs = []; for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i]]);
  // legs + floor shadow first
  segs.forEach(([a, b]) => { if (a.y !== b.y) return; const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
    R(x0, a.y + BW / 2 + 2, x1 - x0, 5, '#0000001f');
    for (let x = Math.ceil((x0 + 10) / 46) * 46; x < x1 - 6; x += 46) { R(x - 2, a.y + BW / 2, 4, 9, '#3c4350'); R(x - 4, a.y + BW / 2 + 8, 8, 2, '#2a2f38'); } });
  const body = (pad, col) => { segs.forEach(([a, b]) => { const x0 = Math.min(a.x, b.x) - BW / 2 - pad, y0 = Math.min(a.y, b.y) - BW / 2 - pad; R(x0, y0, Math.abs(b.x - a.x) + BW + pad * 2, Math.abs(b.y - a.y) + BW + pad * 2, col); }); 
    for (let i = 1; i < pts.length - 1; i++) circ(pts[i].x, pts[i].y, BW / 2 + pad + 2, col); };
  body(3, '#120c1c'); body(1, '#9aa3b2'); body(-1, '#2e2a38');
  // rail highlight
  segs.forEach(([a, b]) => { if (a.y === b.y) { const x0 = Math.min(a.x, b.x); R(x0, a.y - BW / 2, Math.abs(b.x - a.x), 1, '#d4dbe6'); } });
  // moving chevrons show the direction the waste travels
  cx.save(); cx.strokeStyle = '#ffd23f'; cx.globalAlpha = 0.55; cx.lineWidth = 2;
  segs.forEach(([a, b]) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / (len || 1), uy = (b.y - a.y) / (len || 1);
    for (let d = off; d < len; d += 18) { const x = a.x + ux * d, y = a.y + uy * d;
      cx.beginPath(); cx.moveTo(x - ux * 3 - uy * 4, y - uy * 3 - ux * 4); cx.lineTo(x + ux * 2, y + uy * 2); cx.lineTo(x - ux * 3 + uy * 4, y - uy * 3 + ux * 4); cx.stroke(); }
  });
  cx.restore();
  // roller hubs at the turns
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i]; circ(p.x, p.y, 5, '#5a6170'); circ(p.x, p.y, 2, '#c8ced8'); const ang = t * 6; R(p.x + Math.cos(ang) * 3 - 1, p.y + Math.sin(ang) * 3 - 1, 2, 2, '#c8ced8'); }
  // end stopper by the warehouse
  { const e = pts[pts.length - 1]; R(e.x - 2, e.y - BW / 2 - 3, 4, BW + 6, '#e8413b'); }
  // supplier truck (start)
  const sy = P.ys[0] + 40;
  OB(2, sy - 34, 34, 22, '#e8e0d0'); OB(2, sy - 22, 14, 10, '#3b8fe0'); circ(10, sy - 10, 4, '#222'); circ(28, sy - 10, 4, '#222');
  txt(L.icon, 19, sy - 26, 12);
  // warehouse (end)
  const wh = P.wh, full = f.stock >= capOf();
  const wx = clamp(wh.x - 26, 4, CW - 56);
  OB(wx, wh.y - 64, 52, 46, full ? '#7a1420' : '#5a4a3a'); R(wx, wh.y - 64, 52, 8, full ? '#e8413b' : '#8a6a4a');
  for (let k = 0; k < Math.min(f.stock, 12); k++) drawMat(L, L.steps.length, wx + 9 + (k % 4) * 11, wh.y - 22 - Math.floor(k / 4) * 12, t, 14);
  txt(f.stock + '/' + capOf(), wx + 26, wh.y - 72, 10, full ? '#ff6b62' : '#ffd23f');
  // player character near warehouse
  const spr = CHSPR[SV.char] || CHSPR.boy; const px = wx > 180 ? wx - 30 : wx + 60; cx.drawImage(spr, px, wh.y - 52 + (Math.sin(t * 4) > 0 ? -1 : 0), 32, 44);
  // machines
  const neck = bottleneck(f);
  P.slots.forEach((sl, i) => {
    const m = f.mach[i], st = L.steps[i], work = !!(m.it && !m.out);
    drawMachine(st.m, sl.x, sl.y, work, t, f.lv[i], L, i);
    // label plate
    const lx = sl.x, ly = sl.y + 58;
    const lab = AR() ? st.ar : st.s;
    if (SV.labels) {
    // compact label: number + name + tiny output icon (full in->out is on tap / step strip)
    let fs = 9; cx.font = 'bold ' + fs + 'px "Noto Kufi Arabic","Pixelify Sans",sans-serif'; let tw = cx.measureText(lab).width; if (tw > 76) { fs = Math.max(7, fs * 76 / tw); tw = 76; }
    const pw = tw + 36;
    R(lx - pw / 2, ly - 7, pw, 14, work ? '#3a2f12cc' : '#0008');
    circ(lx - pw / 2, ly, 7, work ? '#ffd23f' : '#fff'); txt(nAr(i + 1), lx - pw / 2, ly + 1, 9, '#1a1020');
    txt(lab, lx - 4, ly, fs, work ? '#ffd23f' : '#fff');
    drawMat(L, i + 1, lx + pw / 2 - 9, ly + 7, t, 13);
    }
    // progress bar
    R(lx - 30, sl.y - 58, 60, 6, '#120c1c'); R(lx - 29, sl.y - 57, 58 * (m.it ? clamp(m.t / stepTime(f, i), 0, 1) : 0), 4, m.out ? '#e8413b' : '#7ccf4a');
    // level stars
    if (f.lv[i]) txt(tr('Lv', 'م') + nAr(f.lv[i] + 1), lx + 44, sl.y - 55, 10, '#ffd23f');
    if (i === neck && (Math.floor(t * 3) % 2)) txt(tr('! JAM', '! زحمة'), lx - 40, sl.y - 55, 11, '#ff6b62');
    if (G.upMode) { const c = upCost(f, i), ok = G.money >= c; R(lx - 40, sl.y - 22, 80, 26, ok ? '#ffd23fee' : '#555e'); txt('⬆ ' + fmt(c), lx, sl.y - 9, 13, ok ? '#1a1020' : '#bbb'); }
  });
  // items
  f.items.forEach(it => { const p = P.at(it.s); cx.fillStyle = '#0006'; cx.beginPath(); cx.ellipse(p.x, p.y + 4, 11, 3, 0, 0, 7); cx.fill(); drawMat(L, it.stage + 1, p.x, p.y + 5, t, 26);
    if (it.tr) { cx.strokeStyle = '#ffd23f'; cx.lineWidth = 2; cx.strokeRect(p.x - 15, p.y - 24, 30, 30); txt('👀', p.x, p.y - 30 + Math.sin(t * 6) * 2, 13); } });
  f.mach.forEach((m, i) => { if (m.it && m.it.tr) { const sl = P.slots[i]; txt('👀', sl.x + 40, sl.y - 40 + Math.sin(t * 6) * 2, 15); } });
  // particles / floating text
  parts.forEach(p => { R(p.x, p.y, p.s, p.s, p.col); });
  fx.forEach(e => { txt(e.s, e.x, e.y - e.t * 30, 11, e.col, 'center'); });
  if (full && Math.floor(t * 2) % 2) txt(tr('WAREHOUSE FULL · SELL!', 'المخزن فل · بيع!'), CW / 2, CH - 18, 14, '#ff6b62');

}
function stepFx(dt) {
  parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter(p => p.t < p.life);
  if (parts.length > 120) parts.splice(0, parts.length - 120);
  fx.forEach(e => { e.t += dt; }); fx = fx.filter(e => e.t < 1.2);
}

/* tap on canvas */
const LBT = {x: 34, y: CH - 38, w: 84, h: 22};
cv.addEventListener('pointerdown', e => {
  if (!G || G.paused || G.ended || mzBlock) return;
  audio();
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CW, y = (e.clientY - r.top) / r.height * CH;
  const f = G.fac[G.cur]; if (!f) return; const P = layout(f), L = LINE[f.id];
  if (x >= LBT.x && x <= LBT.x + LBT.w && y >= LBT.y - 4 && y <= LBT.y + LBT.h + 4) { SV.labels = !SV.labels; save(); SFX.press(); return; }
  let hit = -1, bd = 1e9; P.slots.forEach((sl, i) => { const d = Math.abs(x - sl.x) + Math.abs(y - sl.y); if (d < bd && Math.abs(x - sl.x) < 62 && Math.abs(y - sl.y) < 70) { bd = d; hit = i; } });
  if (hit < 0) return;
  if (G.upMode) { buyUpgrade(f, hit); return; }
  const m = f.mach[hit];
  G.taps++; G.lastTap = G.tPlay;
  if (m.it && !m.out) { m.t += stepTime(f, hit) * 0.22; m.shake = 1; puff(P.slots[hit].x, P.slots[hit].y - 30, '#ffd23f', 3, -50); SFX.tap(); addFx(P.slots[hit].x + rnd(-20, 20), P.slots[hit].y - 40, tr('FASTER!', 'أسرع!'), '#ffd23f'); }
  else SFX.press();
  showFact(L, hit);
});
let factT = 0;
function showFact(L, i, auto) {
  const s = L.steps[i], fa = (T.FA[L.id] || [])[i] || '';
  const from = i === 0 ? tr(L.waste, L.wasteAr) : stepName(L.steps[i - 1]), look = s.look;
  $('fact').innerHTML = '<div class="fh"><span class="fn">' + nAr(i + 1) + '</span><b>' + esc(stepName(s)) + '</b>' + (auto ? '<em>👀 ' + tr('your batch is here', 'شحنتك هني') + '</em>' : '') + '<span class="fmi">' + matImg(L, i, 'fmx') + AW() + matImg(L, i + 1, 'fmx') + '</span><button class="fb fb-m" title="">' + (SV.factMin ? '▴' : '▾') + '</button><button class="fb fb-x">✕</button></div>' +
    '<div class="fio"><div>' + matImg(L, i) + '<small>' + tr('goes in', 'يدخل') + '</small><b>' + esc(matName(L, i)) + '</b></div><i>' + AW() + '</i><div class="o">' + matImg(L, i + 1) + '<small>' + tr('comes out', 'يطلع') + '</small><b>' + esc(matName(L, i + 1)) + '</b></div></div>' +
    '<p>' + esc(AR() ? fa : s.f) + '</p><small>' + esc(AR() ? s.s : s.ar) + '</small>';
  const f = G && G.fac[L.id], sl = f ? layout(f).slots[i] : null;
  $('fact').classList.toggle('low', !!(sl && sl.y < CH / 2));
  $('fact').classList.toggle('min', !!SV.factMin);
  $('fact').classList.remove('hidden'); factT = auto ? 5 : 4;
  $('steps').querySelectorAll('.st').forEach((e, k) => e.classList.toggle('sel', k === i));
}
$('fact').addEventListener('pointerdown', e => {
  const b = e.target.closest('.fb'); e.stopPropagation();
  if (!b && !SV.factMin) return;
  SFX.press();
  if (b && b.classList.contains('fb-x')) { factT = 0; $('fact').classList.add('hidden'); $('steps').querySelectorAll('.st.sel').forEach(x => x.classList.remove('sel')); return; }
  SV.factMin = !SV.factMin; save(); $('fact').classList.toggle('min', SV.factMin);
  const m = $('fact').querySelector('.fb-m'); if (m) m.textContent = SV.factMin ? '▴' : '▾';
  factT = Math.max(factT, 4);
});
const stepName = s => AR() ? s.ar : s.s;
function renderSteps(f) {
  const L = LINE[f.id];
  let h = '<span class="io in">' + L.icon + ' ' + esc(tr(L.waste, L.wasteAr)) + '</span>';
  L.steps.forEach((s, i) => { h += '<i>›</i><button class="st" data-st="' + i + '"><span>' + nAr(i + 1) + '</span>' + esc(stepName(s)) + matImg(L, i + 1, 'si') + '</button>'; });
  h += '<i>›</i><span class="io out">📦 ' + esc(tr(L.out, L.outAr)) + '</span>';
  $('steps').innerHTML = h;
}
function updSteps() {
  const f = G.fac[G.cur]; if (!f) return;
  $('steps').querySelectorAll('.st').forEach((e, i) => { const m = f.mach[i]; e.classList.toggle('on', !!(m.it && !m.out)); e.classList.toggle('tr', !!(m.it && m.it.tr)); });
  const tracked = $('steps').querySelector('.st.tr'); if (tracked) tracked.scrollIntoView({block: 'nearest', inline: 'center'});
}
$('steps').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b || !G) return; SFX.press(); showFact(LINE[G.cur], +b.dataset.st); });
function buyUpgrade(f, i) {
  const c = upCost(f, i);
  if (G.money < c) { SFX.bad(); say('broke', false, 3); return; }
  G.money -= c; f.lv[i]++; SFX.build(); const P = layout(f); puff(P.slots[i].x, P.slots[i].y, '#ffd23f', 12, -60);
  addFx(P.slots[i].x, P.slots[i].y - 50, tr('LEVEL ' + (f.lv[i] + 1) + '!', 'مستوى ' + nAr(f.lv[i] + 1) + '!'), '#7ccf4a');
  G.flags.upgraded = true; if (!G.flags.upSaid) { G.flags.upSaid = true; say('upg', false, 3); }
  updHUD();
}

/* ---------------- city ---------------- */
const PLOTS = {rush: 4, inf: 8};
const BLURB_AR = {
  pectin: 'المادة اللي تخلي المربى والروب يتماسكون. قشر الحمضيات فيه ٢٠–٣٠٪ بكتين.',
  coffee: '"قهوة" بدون كافيين من نوى التمر المحمّص. وفي ناس يقطون أطنان نوى كل سنة.',
  mush: 'تفل القهوة أصلاً مبستر من التحضير: أحسن أرض للفطر المحاري.',
  bsf: 'يرقات ذبابة الجندي الأسود تاكل بقايا الأكل وتطلع علف فيه ٤٠٪ بروتين.',
  whey: 'الشرش كان ينكب. الحين صار البودرة المفضلة بالجيم.',
  chito: 'من قشر الربيان إلى ضمادات طبية ومعالجة مياه ومستحضرات تجميل.',
  ethanol: 'الخبز نصه نشا. إنزيمات وخميرة تحوله كحول للمعقمات.',
  biogas: 'بدون أكسجين ومع ميكروبات وايد: البقايا تصير ميثان ثم كهرباء.'
};
const unitT = u => AR() ? u.replace('kg', 'كيلو').replace(' L', ' لتر').replace('1 MWh', '١ ميغاواط·ساعة').replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : u;
const bName = b => AR() ? b.ar : b.n;
function bldIcon(L) {
  const c = document.createElement('canvas'); c.width = 60; c.height = 36; const x = c.getContext('2d');
  x.fillStyle = '#120c1c'; x.fillRect(4, 10, 52, 26); x.fillStyle = '#8a8aa0'; x.fillRect(6, 12, 48, 22);
  x.fillStyle = '#120c1c'; x.fillRect(40, 0, 10, 14); x.fillStyle = '#c04040'; x.fillRect(42, 2, 6, 10);
  x.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) x.fillRect(9 + i * 9, 17, 6, 5);
  x.fillStyle = '#3a3258'; x.fillRect(22, 24, 14, 10);
  return c;
}
/* campus map: Faculty of Science courtyard (Gemini art) + code animation */
const PLOT_POS = [[29, 46], [71, 46], [29, 61], [71, 61], [29, 76], [71, 76], [29, 91], [71, 91]];
const PLOT_POS4 = [[30, 55], [70, 55], [30, 82], [70, 82]]; // % of map (x centre, y base)
let walkerURL = '';
const SHORT = {pectin: ['Pectin', 'بكتين'], coffee: ['Pit coffee', 'قهوة نوى'], mush: ['Mushrooms', 'فطر'], bsf: ['Larvae meal', 'علف يرقات'], whey: ['Whey', 'واي بروتين'], chito: ['Chitosan', 'كيتوزان'], ethanol: ['Ethanol', 'إيثانول'], biogas: ['Power', 'كهرباء']};
function renderCity() {
  const n = PLOTS[G.mode];
  if (!walkerURL) { const c = document.createElement('canvas'); drawTo(c, CHSPR.boy); walkerURL = c.toDataURL(); }
  let h = '<div class="map' + (n === 4 ? ' few' : '') + '"><div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div>' +
    '<div class="sign"><b>' + tr('FACULTY OF SCIENCE', 'كلية العلوم') + '</b><span>' + tr('Sabah Al-Salem University City', 'مدينة صباح السالم الجامعية') + '</span></div>' +
    '<div class="helix"></div>';
  for (let k = 0; k < 4; k++) h += '<img class="walker w' + k + '" src="' + walkerURL + '" alt="">';
  for (let i = 0; i < n; i++) {
    const id = G.order[i], p = (n === 4 ? PLOT_POS4 : PLOT_POS)[i], st = 'left:' + p[0] + '%;top:' + p[1] + '%';
    if (id) { const f = G.fac[id], L = LINE[id], full = f.stock >= capOf();
      h += '<button class="lot built" data-f="' + id + '" style="' + st + '"><span class="smoke"><i></i><i></i><i></i></span><span class="top"><span class="tag">' + L.icon + ' ' + esc(tl(SHORT[id])) + '</span><span class="stk' + (full ? ' full' : '') + '">' + nAr(f.stock) + '/' + nAr(capOf()) + '</span></span><img src="img/bld_' + id + '.png" alt=""></button>'; }
    else h += '<button class="lot empty" data-b="1" style="' + st + '"><span class="pad"><i></i><i></i><b>+</b></span><span class="tag">' + tr('BUILD', 'ابنِ مصنع') + '</span></button>';
  }
  h += '</div><p class="csub">' + tr('Tap a lab-factory to watch its line. Tap + to build.', 'دوس على المصنع تشوف خط الإنتاج، ودوس + تبني جديد.') + '</p>';
  $('city').innerHTML = h;
}
$('city').addEventListener('click', e => {
  if (!G || mzBlock) return; audio();
  const b = e.target.closest('.lot'); if (!b) return;
  SFX.press();
  if (b.dataset.f) enterFactory(b.dataset.f); else openBuild();
});
function openBuild() {
  const rows = T.LINES.filter(L => !G.fac[L.id]).sort((a, b) => a.cost - b.cost);
  $('bl').innerHTML = rows.map(L => {
    const lockT = G.tut >= 0 && G.tut < 3 && L.id !== 'pectin';
    const ok = G.money >= L.cost && !lockT;
    const buyers = T.BUYERS.filter(b => b.buys[L.id]).map(bName).slice(0, 3).join('، ');
    const steps = L.steps.map((s, i) => nAr(i + 1) + ' ' + stepName(s)).join(AW());
    return '<div class="bc' + (lockT ? ' lock' : '') + '" data-l="' + L.id + '"><span class="ic">' + L.icon + '</span><div><b>' + esc(tr(L.n, L.ar)) + '</b>' +
      '<small class="flow">' + esc(tr(L.waste, L.wasteAr)) + ' <i>(' + esc(tr(L.from, L.fromAr)) + ')</i> ← ' + esc(tr(L.out, L.outAr)) + '</small>' +
      '<small>' + esc(tr(L.blurb, BLURB_AR[L.id])) + '</small><small class="stp">' + esc(steps) + '</small>' +
      '<small>' + tr('Sells ~', 'يتباع ~') + fmt(L.price) + ' ' + KDs() + ' / ' + esc(unitT(L.unit)) + ' · ' + tr('buyers: ', 'المشترين: ') + esc(buyers) + '</small></div>' +
      '<button class="btn' + (ok ? ' big' : '') + '" data-build="' + L.id + '"' + (ok ? '' : ' disabled') + '>' + fmt(L.cost) + '<br>' + KDs() + '</button></div>';
  }).join('') || '<p class="empty-m">' + tr('You built everything. Tycoon behaviour.', 'بنيت كل شي. تصرفات هوامير.') + '</p>';
  $('sh-build').classList.remove('hidden'); mzPos();
  tutEvent('buildOpen');
}
$('bl').addEventListener('click', e => {
  const b = e.target.closest('[data-build]'); if (!b || b.disabled) return;
  const L = LINE[b.dataset.build]; if (G.money < L.cost) return;
  if (G.order.length >= PLOTS[G.mode]) { toast('', tr('No empty plot left.', 'ما في أرض فاضية.')); return; }
  G.money -= L.cost; G.fac[L.id] = newFactory(L.id); G.order.push(L.id);
  SFX.build(); $('sh-build').classList.add('hidden'); mzPos();
  toast(tr('FACTORY BUILT', 'تم بناء المصنع'), L.icon + ' ' + tr(L.n, L.ar), 'gta');
  updHUD(); enterFactory(L.id); tutEvent('built');
});

/* ---------------- views ---------------- */
function enterFactory(id) {
  G.view = 'fac'; G.cur = id; G.upMode = false;
  $('city').classList.add('hidden'); $('fac').classList.remove('hidden');
  const L = LINE[id];
  $('fac-n').textContent = L.icon + ' ' + tr(L.n, L.ar);
  $('fac-s').textContent = tr('Tap a step to learn it', 'دوس على أي خطوة تفهمها');
  renderSteps(G.fac[id]);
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
$('nb-up').onclick = () => { if (!G || mzBlock || G.view !== 'fac') return; SFX.press(); G.upMode = !G.upMode; updNav(); if (G.upMode) toast(tr('UPGRADE MODE', 'وضع التطوير'), tr('Tap a machine to upgrade it. Fix the JAM first.', 'دوس على مكينة تطورها. ابدأ باللي عندها زحمة.')); tutEvent('upMode'); };
$('nb-mkt').onclick = () => { if (!G || mzBlock) return; audio(); SFX.press(); openMarket(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { b.closest('.sheet').classList.add('hidden'); mzPos(); SFX.press(); tutEvent('close'); });

/* ---------------- market: supply & demand ---------------- */
let mkSel = null;
function openMarket(line) {
  const have = G.order.filter(id => G.fac[id]);
  if (line && G.fac[line]) mkSel = line;
  if (!mkSel || !G.fac[mkSel]) mkSel = have.slice().sort((a, b) => G.fac[b].stock - G.fac[a].stock)[0] || null;
  renderMarket();
  $('sh-mkt').classList.remove('hidden'); mzPos();
  tutEvent('mktOpen');
}
const canSell = (lineId, buyerId) => Math.min(G.fac[lineId].stock, Math.floor(G.dem[buyerId] + 1e-6));
function demBar(id) { const d = demLabel(id); return '<div class="dm ' + d[1] + '"><i style="width:' + Math.round(demR(id) * 100) + '%"></i><span>' + d[2] + ' ' + d[0] + ' · ' + tr('wants ', 'يبون ') + nAr(Math.floor(G.dem[id] + 1e-6)) + '</span></div>'; }
function renderMarket() {
  const have = G.order;
  $('mk-tabs').innerHTML = have.map(id => '<button data-t="' + id + '" class="' + (id === mkSel ? 'on' : '') + '">' + LINE[id].icon + ' ' + esc(tr(LINE[id].out, LINE[id].outAr)) + (G.fac[id].stock ? '<em>' + nAr(G.fac[id].stock) + '</em>' : '') + '</button>').join('');
  if (!mkSel) { $('mk').innerHTML = '<p class="empty-m">' + tr('Build a factory first. You can’t sell vibes.', 'ابنِ مصنع أول. ما تقدر تبيع هوا.') + '</p>'; return; }
  const L = LINE[mkSel], f = G.fac[mkSel], n = f.stock;
  let h = '<p class="mk-info">' + L.icon + ' <b>' + esc(tr(L.out, L.outAr)) + '</b> · ' + tr('in stock: ', 'عندك: ') + '<b>' + nAr(n) + '</b> × ' + esc(unitT(L.unit)) + (G.ev && G.ev.fx.price && G.ev.fx.price[mkSel] ? ' · 🔥 ' + esc(tr(G.ev.t, G.ev.ar)) : '') + '</p>' +
    '<p class="mk-rule">' + tr('💡 Hungry buyers pay more. Every batch you sell fills them up and the price drops. Wait and they get hungry again.', '💡 المشتري الجوعان يدفع أكثر. كل ما تبيعه يشبع والسعر ينزل، وإذا انتظرت يرجع يجوع.') + '</p>';
  if (T.BUYERS.some(b => LOGO[b.id] && b.buys[mkSel])) h += '<p class="logo-note">' + tr('Logos belong to their owners · no affiliation, just for learning', 'اللوقوات لأصحابها · ما في أي ارتباط، بس للتعلّم') + '</p>';
  T.BUYERS.filter(b => b.buys[mkSel]).sort((a, b) => priceOf(mkSel, b.id) - priceOf(mkSel, a.id)).forEach(b => {
    const p = priceOf(mkSel, b.id), base = L.price, cls = p > base * 1.03 ? 'up' : p < base * 0.97 ? 'dn' : '';
    const cd = (G.hagCd[b.id] || 0) > G.tPlay, k = canSell(mkSel, b.id), isReq = G.req && G.req.buyer === b.id && G.req.line === mkSel;
    h += '<div class="by' + (isReq ? ' rq' : '') + '"><span class="pic" style="background:' + b.bg + '">' + picHTML(b) + '</span><div><b>' + esc(bName(b)) + '</b>' + (isReq ? ' <span class="rqt">📋 ' + tr('ORDER +30%', 'طلبية +٣٠٪') + '</span>' : '') + '<div class="w">' + esc(tr(b.where, b.whereAr)) + '</div><div class="pr ' + cls + '">' + fmt(p) + ' ' + KDs() + ' / ' + esc(unitT(L.unit)) + (cls === 'up' ? ' ▲' : cls === 'dn' ? ' ▼' : '') + '</div>' + demBar(b.id) + '</div>' + useHTML(b) +
      '<div class="acts"><button class="btn big" data-sell="' + b.id + '"' + (k ? '' : ' disabled') + '>' + (k ? tr('SELL ', 'بيع ') + nAr(k) + ' = ' + fmt(p * k) : (n ? tr('They’re full', 'شبعانين') : tr('No stock', 'ما عندك'))) + '</button><button class="btn" data-hag="' + b.id + '"' + (k && !cd ? '' : ' disabled') + '>🤝 ' + (cd ? tr('upset…', 'زعلانين…') : tr('HAGGLE', 'فاوض')) + '</button></div></div>';
  });
  $('mk').innerHTML = h;
}
const useOpen = new Set();
function useHTML(b) {
  const u = T.USE && T.USE[b.id] && T.USE[b.id][mkSel]; if (!u) return '';
  const key = b.id + '|' + mkSel, open = useOpen.has(key), L = LINE[mkSel];
  let h = '<button class="usebtn" data-use="' + key + '">💡 ' + tr('What could they make with it?', 'شنو ممكن يسوون فيه؟') + ' ' + (open ? '▴' : '▾') + '</button>';
  if (open) h += '<div class="use">' + matImg(L, L.steps.length, 'uimg') + '<ul>' + u.map(x => '<li><i>' + x[0] + '</i>' + esc(tr(x[1], x[2])) + '</li>').join('') + '</ul><small>' + tr('Example of a real use · not a claim about this company', 'مثال لاستخدام فعلي · مو كلام عن الشركة نفسها') + '</small></div>';
  return h;
}
$('mk-tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; mkSel = b.dataset.t; SFX.press(); renderMarket(); });
$('mk').addEventListener('click', e => {
  const ub = e.target.closest('[data-use]'); if (ub) { const k = ub.dataset.use; useOpen.has(k) ? useOpen.delete(k) : useOpen.add(k); SFX.press(); renderMarket(); return; }
  const s = e.target.closest('[data-sell]'), hg = e.target.closest('[data-hag]');
  if (s && !s.disabled) sell(mkSel, s.dataset.sell, 1);
  if (hg && !hg.disabled) haggle(mkSel, hg.dataset.hag);
});
function sell(lineId, buyerId, mult) {
  const f = G.fac[lineId], n = canSell(lineId, buyerId);
  if (!n) { if (f.stock) say('full2', false, 3.5); return 0; }
  const p = Math.round(priceOf(lineId, buyerId) * mult);
  let total = p * n, bonus = 0;
  const R = G.req;
  if (R && R.line === lineId && R.buyer === buyerId) { const k = Math.min(n, R.n - R.got); bonus = Math.round(p * 0.3 * k); R.got += k; }
  total += bonus;
  G.money += total; G.earned += total; f.earned += total; G.salesN += n; f.stock -= n;
  G.dem[buyerId] = Math.max(0, G.dem[buyerId] - n);
  SFX.cash(); toast(tr('SOLD to ', 'بعت لـ ') + bName(BUY[buyerId]), nAr(n) + ' × ' + fmt(p) + (bonus ? ' ' + plus(bonus) + ' 📋' : '') + ' = ' + plus(total) + ' ' + KDs());
  if (R && R.got >= R.n) { G.req = null; G.reqDone++; G.reqT = G.mode === 'rush' ? 12 : 45; setTimeout(() => say('orderOk', false, 4, 'yay'), 300); renderReq(); }
  flashDelta(total); updHUD(); renderMarket(); tutEvent('sold');
  return total;
}

/* haggle: pick how much extra to ask. Chance depends on how hungry the buyer is. */
const ASKS = [0.1, 0.25, 0.4];
const pct = a => '⁦+' + nAr(Math.round(a * 100)) + '٪⁩';   // isolated so "+" stays in front in Arabic
const plus = n => '⁦+' + fmt(n) + '⁩';
let HG = null;
function hagChance(lineId, buyerId, ask) {
  let c = 0.2 + 0.8 * demR(buyerId) - ask * 1.4;
  if (G.ev && G.ev.fx.price && G.ev.fx.price[lineId]) c += 0.1;
  if (G.req && G.req.buyer === buyerId) c += 0.1;
  return clamp(c, 0.05, 0.95);
}
function mood(c) { return c > 0.7 ? ['😍', tr('easy', 'سهلة')] : c > 0.45 ? ['🙂', tr('maybe', 'ممكن')] : c > 0.2 ? ['🤨', tr('hard', 'صعبة')] : ['😤', tr('no way', 'مستحيل تقريباً')]; }
function haggle(lineId, buyerId) {
  const b = BUY[buyerId], L = LINE[lineId];
  HG = {lineId, buyerId};
  $('hg-pic').innerHTML = picHTML(b); $('hg-pic').style.background = b.bg;
  $('hg-n').textContent = bName(b); $('hg-w').textContent = tr(b.where, b.whereAr);
  $('hg-t').textContent = '“' + tr(b.line, b.lineAr) + '”';
  const p = priceOf(lineId, buyerId), k = canSell(lineId, buyerId);
  $('hg-info').innerHTML = '<p>' + tr('Their offer now: ', 'عرضهم الحين: ') + '<b>' + fmt(p) + ' ' + KDs() + '</b> × ' + nAr(k) + '</p>' + demBar(buyerId) +
    '<small>' + tr('Hungrier buyer = easier to say yes. Ask more = riskier.', 'كل ما كانوا جوعانين أكثر، يوافقون أسهل. وكل ما طلبت أكثر، زادت المخاطرة.') + '</small>';
  $('hg-asks').innerHTML = ASKS.map(a => { const c = hagChance(lineId, buyerId, a), m = mood(c); return '<button class="ask" data-ask="' + a + '"><b>' + pct(a) + '</b><span>' + fmt(p * (1 + a) * k) + ' ' + KDs() + '</span><em>' + m[0] + ' ' + m[1] + ' · ' + nAr(Math.round(c * 100)) + '٪</em></button>'; }).join('');
  $('hg-asks').classList.remove('hidden');
  $('hg-r').textContent = ''; $('hg-r').className = 'hg-r';
  $('hg-act').innerHTML = '<button class="btn sm" data-hx="close">' + tr('Never mind', 'خلاص، بلاها') + '</button>';
  $('haggle').classList.remove('hidden'); SFX.press();
}
$('hg-asks').addEventListener('click', e => {
  const b = e.target.closest('[data-ask]'); if (!b || !HG) return;
  const ask = +b.dataset.ask, {lineId, buyerId} = HG, c = hagChance(lineId, buyerId, ask), roll = Math.random(), r = $('hg-r');
  $('hg-asks').classList.add('hidden');
  if (roll < c) {
    const y = tl(pick(T.HAG_YES)), got = sell(lineId, buyerId, 1 + ask);
    r.className = 'hg-r ok'; r.textContent = y + '\n' + pct(ask) + ' · ' + plus(got) + ' ' + KDs();
    $('hg-act').innerHTML = '<button class="btn big" data-hx="close">' + tr('NICE', 'حلو!') + '</button>'; setTimeout(() => say('hagOk', false, 3), 400);
  } else if (roll < c + 0.3) {
    const half = ask / 2; HG.counter = half;
    r.className = 'hg-r mid'; r.textContent = tl(pick(T.HAG_MID)) + '\n' + tr('Counter-offer: ', 'عرض مضاد: ') + pct(half);
    $('hg-act').innerHTML = '<button class="btn big" data-hx="take">' + tr('ACCEPT ', 'أقبل ') + pct(half) + '</button><button class="btn" data-hx="close">' + tr('No thanks', 'لا شكراً') + '</button>'; SFX.press();
  } else {
    G.hagCd[buyerId] = G.tPlay + (G.mode === 'rush' ? 6 : 15);
    G.dem[buyerId] = Math.max(0, G.dem[buyerId] - BUY[buyerId].need * 0.15);
    r.className = 'hg-r no'; r.textContent = tl(pick(T.HAG_NO)) + '\n' + tr('They’re upset and want a bit less for now.', 'زعلوا وصاروا يبون أقل شوي.');
    $('hg-act').innerHTML = '<button class="btn big" data-hx="close">' + tr('OK', 'أوكي') + '</button>'; SFX.bad(); setTimeout(() => say('hagNo', false, 3), 400);
  }
  renderMarket();
});
$('hg-act').addEventListener('click', e => {
  const b = e.target.closest('[data-hx]'); if (!b) return;
  if (b.dataset.hx === 'take' && HG && HG.counter) { const got = sell(HG.lineId, HG.buyerId, 1 + HG.counter); const r = $('hg-r'); r.className = 'hg-r ok'; r.textContent = tr('Deal!', 'تم الاتفاق!') + '\n' + plus(got) + ' ' + KDs(); HG.counter = 0; $('hg-act').innerHTML = '<button class="btn big" data-hx="close">' + tr('NICE', 'حلو!') + '</button>'; return; }
  $('haggle').classList.add('hidden'); HG = null; SFX.press();
});

/* ---------------- orders (deadline contracts) ---------------- */
function newReq() {
  const have = G.order.filter(id => G.fac[id]); if (!have.length) return;
  const line = pick(have), bs = T.BUYERS.filter(b => b.buys[line]), b = pick(bs);
  const n = G.mode === 'rush' ? 2 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 4);
  const t = G.mode === 'rush' ? 25 : 90;
  G.req = {line, buyer: b.id, n, got: 0, t, t0: t};
  G.dem[b.id] = Math.max(G.dem[b.id], n);
  SFX.coin(); if ($('mz').classList.contains('hidden') && !G.flags.orderSaid) { G.flags.orderSaid = true; say('order', false, 5, 'point'); }
  renderReq();
}
function renderReq() {
  const R = G && G.req; $('req').classList.toggle('hidden', !R); if (!R) return;
  const L = LINE[R.line], b = BUY[R.buyer];
  $('req').innerHTML = '<span class="rq-i">📋</span><span class="rq-t"><b>' + esc(bName(b)) + '</b> ' + tr('wants', 'تبي') + ' <b>' + nAr(R.n - R.got) + ' × ' + L.icon + ' ' + esc(tr(L.out, L.outAr)) + '</b> · ' + tr('bonus +30%', 'بونص +٣٠٪') + '</span><span class="rq-c' + (R.t < 8 ? ' low' : '') + '">⏳ ' + nAr(Math.ceil(R.t)) + '</span><i style="width:' + Math.round(R.t / R.t0 * 100) + '%"></i>';
}
$('req').addEventListener('click', () => { if (!G || !G.req || mzBlock) return; SFX.press(); openMarket(G.req.line); });

/* ---------------- HUD ---------------- */
let deltaT = 0;
function flashDelta(n) { $('h-delta').textContent = '+' + fmt(n); deltaT = 1.2; }
function updHUD() {
  $('h-kd').textContent = fmt(G.money);
  const st = totalStock(); $('nb-stock').textContent = nAr(st);
  const full = G.order.some(id => G.fac[id].stock >= capOf());
  $('nb-stock').classList.toggle('full', full);
  if (G.mode === 'rush') { $('h-time').textContent = nAr(Math.ceil(G.time)); $('h-time').classList.toggle('low', G.time <= 10); }
  else $('h-time').textContent = '∞';
  $('h-mid').innerHTML = G.ev ? '🔥 <b>' + esc(tr(G.ev.t, G.ev.ar)) + '</b><br>' + esc(tr(G.ev.d, G.ev.dar)) : tr('Revenue', 'الإيرادات') + ' <b>' + fmt(G.earned) + '</b><br>' + nAr(G.order.length) + ' ' + tr(G.order.length === 1 ? 'factory' : 'factories', 'مصنع');
}

/* ---------------- mascot ---------------- */
let mzBlock = false, mzT = 0, mzCb = null;
function say(key, block = false, dur = 5, pose = 'talk', cb = null) {
  const l = T.TALK[key] || key;
  const main = AR() ? l[1] : l[0], sub = AR() ? l[0] : l[1];
  $('mz-p').innerHTML = main; $('mz-s').textContent = sub ? sub.replace(/<[^>]+>/g, '') : '';
  $('mz-img').src = 'img/khalas_' + pose + '.png';
  $('mz').classList.remove('hidden'); $('mz').classList.toggle('go', !block); mzPos();
  mzBlock = block; mzCb = cb; mzT = block ? 0 : dur + (SV.big ? 1.5 : 0);
  $('dim').classList.toggle('hidden', !block);
  for (let i = 0; i < 4; i++) setTimeout(SFX.talk, i * 60);
}
function mzPos() { $('mz').classList.toggle('top', !$('sh-mkt').classList.contains('hidden') || !$('sh-build').classList.contains('hidden')); }
function hideMz() { $('mz').classList.add('hidden'); $('dim').classList.add('hidden'); mzBlock = false; }
$('mz-ok').onclick = () => { if (!mzBlock) return; SFX.press(); hideMz(); const cb = mzCb; mzCb = null; cb && cb(); };
$('mz').addEventListener('click', e => { if (!mzBlock && e.target.closest('.mz-b')) { mzT = 0; hideMz(); } });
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
  else if (tt === 2 && ev === 'built') { G.tut = 3; pointAt(null); say('line', true, 0, 'cool', () => { G.tut = 4; G.tutT = 0; say('trace', false, 6, 'point'); setTimeout(() => { if (G && G.tut === 4) { say('tap', false, 7, 'point'); const f = G.fac.pectin; if (f) { const sl = layout(f).slots[0]; pointAt({x: sl.x, y: sl.y - 50}); } } }, 6000); }); }
  else if (tt === 2 && ev === 'close') { G.tut = 1; say('plot', false, 99, 'point'); setTimeout(() => pointAt(document.querySelector('.lot.empty')), 50); }
  else if (tt === 5 && ev === 'upMode' && G.upMode) { const f = G.fac[G.cur], n = f ? bottleneck(f) : -1; if (f && n >= 0) { const sl = layout(f).slots[n]; pointAt({x: sl.x, y: sl.y - 22}); } else pointAt(null); }
  else if (tt === 6 && ev === 'mktOpen') { pointAt(document.querySelector('[data-sell]:not([disabled])')); }
  else if (tt === 6 && ev === 'sold') { G.tut = 7; pointAt(null); setTimeout(() => { if (G && !$('sh-mkt').classList.contains('hidden')) { say('haggle', false, 7, 'cool'); } }, 600); }
}
function tutTick(dt) {
  if (G.tut < 0) return;
  G.tutT += dt;
  const f = G.fac.pectin || G.fac[G.order[0]];
  if (G.tut === 4 && (G.taps >= 4 || G.tutT > 14)) { G.tut = 5; G.tutT = 0; }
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
    // buyers slowly get hungry again
    T.BUYERS.forEach(b => { G.dem[b.id] = Math.min(b.need, G.dem[b.id] + b.need * dt * (G.mode === 'rush' ? 0.035 : 0.012)); });
    // orders
    if (G.tut < 0 || G.tut >= 7) {
      if (G.req) { G.req.t -= dt; if (G.req.t <= 0) { G.req = null; G.reqT = G.mode === 'rush' ? 10 : 40; say('orderLate', false, 4, 'talk'); renderReq(); } }
      else { G.reqT -= dt; if (G.reqT <= 0) newReq(); }
    }
    if (G.mode === 'rush') {
      G.time -= dt;
      if (G.time <= 10 && !G.flags.tenSaid) { G.flags.tenSaid = true; say('ten', false, 6, 'yay'); }
      if (G.time <= 0) { G.time = 0; endRush(); return; }
      tutTick(dt);
    } else {
      G.evT -= dt;
      if (G.evT <= 0) { if (G.ev) { G.ev = null; G.evT = rnd(60, 110); } else { G.ev = pick(T.EVENTS); G.evT = 45; toast(tr('EVENT · ', 'حدث · ') + tr(G.ev.t, G.ev.ar), tr(G.ev.d, G.ev.dar)); } }
      saveT += dt; if (saveT > 5) { saveT = 0; saveEmpire(); }
    }
    if (G.order.length && G.tPlay - G.lastTap > 16 && G.tPlay - idleSaid > 30 && G.view === 'fac' && $('mz').classList.contains('hidden')) { idleSaid = G.tPlay; say('idle', false, 5, 'talk'); }
    if (G.order.some(id => G.fac[id].stock >= capOf()) && !G.flags.fullSaid && $('mz').classList.contains('hidden')) { G.flags.fullSaid = true; say('full', false, 5, 'point'); pointAt($('nb-mkt')); setTimeout(() => { if (arrowTgt === $('nb-mkt')) pointAt(null); }, 5000); }
  }
  if (mzT > 0) { mzT -= dt; if (mzT <= 0 && !mzBlock) hideMz(); }
  if (factT > 0) { factT -= dt; if (factT <= 0) { $('fact').classList.add('hidden'); $('steps').querySelectorAll('.st.sel').forEach(e => e.classList.remove('sel')); } }
  if (deltaT > 0) { deltaT -= dt; if (deltaT <= 0) $('h-delta').textContent = ''; }
  stepFx(dt);
  if (G.view === 'fac') renderFactory(clock);
  if (Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) { updHUD(); renderReq(); if (G.view === 'city') updCityBadges(); else updSteps(); if (!$('sh-mkt').classList.contains('hidden')) updMarketLive(); }
  placeArrow();
}
function updCityBadges() { document.querySelectorAll('.lot.built').forEach(p => { const f = G.fac[p.dataset.f]; if (!f) return; const s = p.querySelector('.stk'); if (!s) return; if (s.dataset.n && +s.dataset.n < f.stock) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } s.dataset.n = f.stock; s.textContent = nAr(f.stock) + '/' + nAr(capOf()); s.classList.toggle('full', f.stock >= capOf()); p.classList.toggle('on', f.mach.some(m => m.it && !m.out)); }); }
let mkLast = '';
function updMarketLive() { const sig = mkSel ? G.fac[mkSel].stock + '|' + Math.round(G.tPlay / 2) + '|' + (G.req ? G.req.got : '') : ''; if (sig !== mkLast) { mkLast = sig; renderMarket(); } }

/* ---------------- start / end ---------------- */
function resetUI() {
  ['sh-build', 'sh-mkt', 'haggle', 'pause'].forEach(id => $(id).classList.add('hidden'));
  hideMz(); pointAt(null); $('fact').classList.add('hidden'); fx = []; parts = []; $('req').classList.add('hidden'); toastQ.length = 0; $('toasts').innerHTML = ''; toastBusy = false;
}
function startRush(withTut) {
  newGame('rush'); resetUI(); show('s-play'); enterCity(); updHUD();
  musicOn();
  if (SV.rushDone && !withTut) {   // played before: no tutorial, straight into the action
    G.tut = -1;
    say(['Again? Clock is running. Tap an empty lot and build!', 'رجعت؟ الوقت بدا. دوس أرض فاضية وابنِ!'], false, 4, 'point');
  } else {
    G.tut = 0;
    say('hi', true, 0, 'cool', () => { G.tut = 1; say('plot', false, 99, 'point'); pointAt(document.querySelector('.lot.empty')); });
  }
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function startEmpire() {
  loadEmpire(); resetUI(); show('s-play');
  if (G.order.length) enterFactory(G.order[0]); else { enterCity(); }
  updHUD(); musicOn();
  if (!SV.emp) say(['Welcome to EMPIRE. Normal speed, no timer, 8 plots. Everything saves on this phone. Build an empire. Or a small kingdom. I’m not picky.', 'أهلاً بالإمبراطورية. بدون وقت، ٨ أراضي، وكل شي ينحفظ بتلفونك. يلا ابنِ إمبراطورية… أو حتى مشيخة صغيرة.'], true, 0, 'yay');
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
const RANKS = [[30000, 'Bio-Refinery Baron', 'هامور المصافي الحيوية'], [18000, 'Waste Wizard', 'ساحر الزبالة'], [9000, 'Junior Tycoon', 'تاجر صاعد'], [3000, 'Peel Collector', 'جامع قشور'], [0, 'Intern (unpaid)', 'متدرب بدون راتب']];
const rankOf = s => { const r = RANKS.find(r => s >= r[0]); return tr(r[1], r[2]); };
function endRush() {
  G.ended = true; musicOff(); SFX.end(); resetUI();
  const score = Math.round(G.earned);
  SV.runs++; const first = !SV.rushDone; SV.rushDone = true; SV.bestRush = Math.max(SV.bestRush, score); save();
  $('r-mode').textContent = tr('RUSH 90 · RESULTS', 'تحدي ٩٠ ثانية · النتيجة');
  $('r-name').textContent = SV.name;
  $('r-score').textContent = fmt(score);
  $('r-title').textContent = rankOf(score);
  $('r-img').src = score >= 9000 ? 'img/khalas_yay.png' : 'img/khalas_cool.png';
  $('r-stats').innerHTML = '<div><b>' + nAr(G.made) + '</b><span>' + tr('batches made', 'شحنة') + '</span></div><div><b>' + nAr(G.order.length) + '</b><span>' + tr('factories', 'مصنع') + '</span></div><div><b>' + nAr(G.reqDone) + '</b><span>' + tr('orders delivered', 'طلبية') + '</span></div>';
  $('r-unlock').classList.toggle('hidden', !first);
  $('r-net').textContent = (score >= SV.bestRush && SV.runs > 1 ? tr('NEW RECORD · ', 'رقم قياسي جديد · ') : tr('Best: ', 'أفضل نتيجة: ') + fmt(SV.bestRush) + ' · ') + tl(T.TALK[score >= 9000 ? 'rich' : 'poor']);
  setTimeout(() => show('s-res'), 700);
  submit({mode: 'rush', score, sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: score}, $('r-net'));
}
function submit(r, out) {
  const url = location.search.includes('debug') ? '' : window.BR_API;
  if (!url) { if (out) out.textContent += tr(' · (offline)', ' · (بدون إنترنت)'); return; }
  const body = JSON.stringify(Object.assign({name: SV.name, char: SV.char, device: SV.device}, r));
  const sending = tr(' · sending…', ' · قاعد يرسل…');
  if (out) out.textContent += sending;
  fetch(url, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body})
    .then(() => { if (out) out.textContent = out.textContent.replace(sending, tr(' · score sent to the board ✓', ' · وصلت النتيجة للوحة ✓')); })
    .catch(() => { if (out) out.textContent = out.textContent.replace(sending, tr(' · could not send (no internet?)', ' · ما وصلت (في إنترنت؟)')); });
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
$('b-post').onclick = () => { if (!G || G.mode !== 'inf') return; saveEmpire(); $('post-r').textContent = tr('Revenue ', 'الإيرادات ') + fmt(G.earned) + ' ' + KDs(); submit({mode: 'inf', score: Math.round(G.earned), sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: Math.round(G.money)}, $('post-r')); SV.empPosted = Math.round(G.earned); save(); };
$('b-quit').onclick = () => {
  if (G && G.mode === 'inf') { saveEmpire(); if (Math.round(G.earned) > (SV.empPosted || 0) + 1000) { submit({mode: 'inf', score: Math.round(G.earned), sorted: G.made, acc: 0, combo: G.order.length, wave: 0, kd: Math.round(G.money)}); SV.empPosted = Math.round(G.earned); save(); } }
  G.paused = false; $('pause').classList.add('hidden'); cancelAnimationFrame(raf); musicOff(); G = null; renderMenu();
};
document.addEventListener('visibilitychange', () => { if (document.hidden && !location.search.includes('debug') && G && !G.ended && cur === 's-play') pause(true); });

/* ---------------- menus ---------------- */
const MENU_JOKES = [
  ['Parking at Shadadiya? No. Space for your factories? Yes.', 'باركن بالشدادية؟ مستحيل. أرض لمصنعك؟ تفضل.'],
  ['The difference between you and a billionaire: 90 seconds and some pectin.', 'الفرق بينك وبين الملياردير: ٩٠ ثانية وشوية بكتين.'],
  ['This game counts as studying. Tell your parents that.', 'هاللعبة تنحسب مذاكرة… قول لأهلك جذي.'],
  ['They said date pits are worthless. Now they’re a 3 KD cold brew.', 'قالوا النوى ما يسوى شي. الحين صار كولد برو بثلاث دنانير.'],
  ['No quiz after the game. Probably.', 'ما في كويز بعد اللعبة… على الأغلب.'],
  ['Some people throw away SO much food. I’m a date. Every day I wonder if I’m next.', 'البعض يقط أكل وايد… وأنا تمرة، فكل يوم أقول: الدور الجاي عليّ؟ 😬'],
  ['Your factory works 24/7. Your group partner? Still “on the way”.', 'مصنعك يشتغل ٢٤ ساعة… وزميلك بالقروب للحين يقول "بالطريق".']
];
function renderMenu() {
  applyLang();
  drawTo($('me-cv'), CHSPR[SV.char] || CHSPR.boy);
  $('me-n').textContent = SV.name;
  $('me-r').textContent = SV.bestRush ? '🏅 ' + rankOf(SV.bestRush) : tr('🔒 Tycoon licence: pending', '🔒 رخصة التاجر: قيد الانتظار');
  $('b-rush-tut').classList.toggle('hidden', !SV.rushDone);
  $('rush-best').textContent = SV.bestRush ? tr('Best: ', 'أفضل نتيجة: ') + fmt(SV.bestRush) + ' ' + KDs() : '';
  $('b-inf').disabled = !SV.rushDone;
  $('inf-sub').textContent = SV.rushDone ? tr('No timer · 8 factories · saves on this phone', 'بدون وقت · ٨ مصانع · ينحفظ بتلفونك') : tr('🔒 Finish the 90-second rush to unlock', '🔒 خلّص تحدي ٩٠ ثانية عشان تنفتح');
  $('inf-best').textContent = SV.emp ? tr('Cash ', 'الكاش ') + fmt(SV.emp.money) + ' ' + KDs() + ' · ' + nAr(SV.emp.order.length) + ' ' + tr('factories', 'مصنع') : '';
  $('mn-say').textContent = tl(pick(MENU_JOKES));
  show('s-menu');
}
$('mn-say').onclick = () => { SFX.talk(); $('mn-say').textContent = tl(pick(MENU_JOKES)); };
function renderCreate() {
  applyLang();
  SV.char = 'boy';
  $('chars').innerHTML = '<div class="hero"><canvas></canvas></div>';
  drawTo($('chars').querySelector('canvas'), CHSPR.boy);
  $('nm').value = SV.name; $('nm-err').textContent = '';
  show('s-create');
}
$('b-create').onclick = () => {
  const n = $('nm').value.trim().replace(/\s+/g, ' ');
  if (n.length < 2) { $('nm-err').textContent = tr('Name needs at least 2 letters.', 'الاسم لازم حرفين على الأقل.'); return; }
  SV.name = n.slice(0, 16); save(); SFX.press(); renderMenu();
};
$('nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('b-create').click(); });
$('b-start').onclick = () => { audio(); SFX.press(); if (!SV.name) renderCreate(); else renderMenu(); };
$('b-edit').onclick = () => { SFX.press(); renderCreate(); };
$('b-rush').onclick = () => { audio(); SFX.press(); startRush(); };
$('b-inf').onclick = () => { if (!SV.rushDone) return; audio(); SFX.press(); startEmpire(); };
$('b-games').onclick = () => { SFX.press(); renderGames('s-menu'); };
$('b-r-games').onclick = () => { SFX.press(); renderGames('s-res'); };
$('b-r-again').onclick = () => { SFX.press(); startRush(); };
$('b-r-tut').onclick = () => { SFX.press(); startRush(true); };
$('b-rush-tut').onclick = () => { audio(); SFX.press(); startRush(true); };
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

/* settings */
function renderSet() {
  applyLang();
  const set = (id, v) => $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
  set('st-lang', SV.lang); set('st-snd', SV.muted ? 0 : 1); set('st-mus', SV.music ? 1 : 0); set('st-exp', SV.explain ? 1 : 0); set('st-big', SV.big ? 1 : 0);
  show('s-set');
}
$('b-set').onclick = $('b-set2').onclick = () => { audio(); SFX.press(); renderSet(); };
$('b-set-back').onclick = () => { SFX.press(); renderMenu(); };
[['st-lang', v => { SV.lang = v; }], ['st-snd', v => { SV.muted = v === '0'; if (master) master.gain.value = SV.muted ? 0 : 0.5; }], ['st-mus', v => { SV.music = v === '1'; if (musicGain) musicGain.gain.value = SV.music ? 0.18 : 0; }],
 ['st-exp', v => { SV.explain = v === '1'; }], ['st-big', v => { SV.big = v === '1'; }]].forEach(([id, fn]) => {
  $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; fn(b.dataset.v); save(); SFX.press(); renderSet(); $('tip').textContent = tl(pick(T.TIPS)); });
});
$('b-wipe').onclick = () => {
  if (!SV.emp) { toast('', tr('Nothing to delete.', 'ما في شي ينمسح.')); return; }
  if (confirm(tr('Delete your Empire progress on this phone? This cannot be undone.', 'تبي تمسح تقدم الإمبراطورية من هالتلفون؟ ما ينرجع.'))) { SV.emp = null; save(); toast('', tr('Empire deleted.', 'انمسحت الإمبراطورية.')); }
};

/* factory guide */
let gSel = 'pectin';
function renderGuide() {
  applyLang();
  $('g-tabs').innerHTML = T.LINES.map(L => '<button data-g="' + L.id + '" class="' + (L.id === gSel ? 'on' : '') + '">' + L.icon + ' ' + esc(tr(L.n, L.ar)) + '</button>').join('');
  const L = LINE[gSel], fa = T.FA[L.id];
  let h = '<div class="g-io"><div class="g-in"><small>' + tr('WASTE IN', 'النفاية اللي تدخل') + '</small><b>' + esc(tr(L.waste, L.wasteAr)) + '</b><span>' + esc(tr(L.from, L.fromAr)) + '</span></div><div class="g-ar">➜</div><div class="g-out"><small>' + tr('PRODUCT OUT', 'المنتج اللي يطلع') + '</small><b>' + esc(tr(L.out, L.outAr)) + '</b><span>~' + fmt(L.price) + ' ' + KDs() + ' / ' + esc(unitT(L.unit)) + '</span></div></div>';
  h += '<p class="g-bl">' + esc(tr(L.blurb, BLURB_AR[L.id])) + '</p><ol class="g-steps">';
  L.steps.forEach((s, i) => { h += '<li><span class="n">' + nAr(i + 1) + '</span><div><b>' + esc(stepName(s)) + '</b> <small>' + esc(AR() ? s.s : s.ar) + ' · ' + esc(tr(T.MACH[s.m].n, T.MACH[s.m].n)) + '</small>' +
      '<div class="fio g"><div>' + matImg(L, i) + '<b>' + esc(matName(L, i)) + '</b></div><i>' + AW() + '</i><div class="o">' + matImg(L, i + 1) + '<b>' + esc(matName(L, i + 1)) + '</b></div></div><p>' + esc(AR() ? fa[i] : s.f) + '</p></div></li>'; });
  h += '</ol><p class="g-buy">' + tr('Buyers: ', 'المشترين: ') + T.BUYERS.filter(b => b.buys[L.id]).map(b => esc(bName(b))).join(' · ') + '</p>';
  $('g-body').innerHTML = h;
  show('s-guide');
}
$('g-tabs').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; gSel = b.dataset.g; SFX.press(); renderGuide(); });
$('b-guide').onclick = () => { SFX.press(); renderGuide(); };
$('b-guide-back').onclick = () => { SFX.press(); renderMenu(); };

$('tip').textContent = '💡 ' + tl(pick(T.TIPS));

/* debug hook for testing */
if (location.search.includes('debug')) window.__brt = {get G() { return G; }, get AT() { return arrowTgt; }, pointAt, update, startRush, startEmpire, SV, sell, tutEvent, LINE, layout, endRush, haggle, newReq, renderMenu, renderSet, renderGuide, openMarket, enterFactory, showFact, newFactory};
