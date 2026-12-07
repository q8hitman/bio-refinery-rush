// BIO-REFINERY RUSH — engine
{
const $ = id => document.getElementById(id);
const W = 180, H = 320;               // logical playfield (pixels)
const CHUTE_X = 90, TOP_Y = 40, PIT_Y = 226, MACH_Y = 250;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ITEM = Object.fromEntries(BR.ITEMS.map(i => [i.id, i]));

/* ---------------- save ---------------- */
const KEY = 'brr_save_v1';
const DEF = {name:'', char:'boy', coat:'white', rushDone:false, bestRush:0, bestInf:0, bestWave:0, xp:0, dex:{}, sorted:{}, missions:[], tiers:{}, ach:{}, muted:false, device:'', runs:0};
let SV;
try { SV = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { SV = Object.assign({}, DEF); }
if (!SV.device) SV.device = Math.random().toString(36).slice(2, 10);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) {} };

/* ---------------- sprites ---------------- */
function mkSprite(rows, map = {}, fromRow = 0) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { let ch = r[i]; if (ch === '.' || ch === ' ') continue; if (y >= fromRow && map[ch]) ch = map[ch]; const col = BR.PAL[ch]; if (!col) continue; x.fillStyle = col; x.fillRect(i, y, 1, 1); } });
  return c;
}
function overlay(base, accs) {
  const rows = base.slice();
  for (const a of accs) BR.ACC[a].forEach((r, y) => { if (!r) return; const b = rows[y].split(''); for (let i = 0; i < r.length; i++) if (r[i] !== '.') b[i] = r[i]; rows[y] = b.join(''); });
  return rows;
}
const coatMap = id => (BR.COATS.find(c => c.id === id) || BR.COATS[0]).map;
const charSprite = (ch, coat) => mkSprite(BR.CHARS[ch].rows, coatMap(coat), 11);
const ISPR = {}; for (const id in BR.SPR) ISPR[id] = mkSprite(BR.SPR[id]);
const GOLDSPR = {}; for (const id in BR.SPR) GOLDSPR[id] = mkSprite(BR.SPR[id], {o:'y',O:'Y',r:'y',R:'Y',b:'y',B:'Y',p:'q',P:'y',g:'y',G:'Y',w:'q',m:'y',M:'Y',s:'q',S:'Y',t:'q',T:'Y',n:'Y',C:'y',u:'q',l:'q',e:'q',h:'Y'});
function drawTo(cv, spr) { const x = cv.getContext('2d'); cv.width = spr.width; cv.height = spr.height; x.imageSmoothingEnabled = false; x.drawImage(spr, 0, 0); }

/* ---------------- audio ---------------- */
let AC = null, master = null, musicGain = null, musicTimer = null, step = 0, musicFast = false;
function audio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = SV.muted ? 0 : 0.5; master.connect(AC.destination); musicGain = AC.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master); } catch (e) { AC = null; }
  return AC;
}
function tone(f, d = 0.08, type = 'square', vol = 0.25, to = 0, dest) {
  if (!AC || SV.muted) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + 0.02);
}
const SFX = {
  ok: c => { const k = Math.pow(2, Math.min(c, 24) / 24); tone(523 * k, 0.07, 'square', 0.18); setTimeout(() => tone(784 * k, 0.09, 'square', 0.16), 55); },
  bad: () => tone(170, 0.25, 'sawtooth', 0.22, 60),
  eject: () => tone(900, 0.12, 'triangle', 0.22, 200),
  coin: () => { tone(988, 0.06, 'square', 0.15); setTimeout(() => tone(1319, 0.14, 'square', 0.15), 60); },
  blip: () => tone(330 + Math.random() * 40, 0.03, 'square', 0.06),
  fever: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.18), i * 70)),
  press: () => tone(260, 0.05, 'square', 0.1),
  gold: () => [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.08, 'triangle', 0.2), i * 50)),
  over: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.25), i * 220))
};
// original chiptune loop: Am - F - C - G
const BASS = [45, 45, 57, 45, 41, 41, 53, 41, 48, 48, 60, 48, 43, 43, 55, 43];
const ARP = [69, 72, 76, 72, 65, 69, 72, 69, 67, 72, 76, 72, 67, 71, 74, 71];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function musicOn() {
  if (!audio() || musicTimer) return;
  const tick = () => {
    if (!SV.muted && AC) {
      const i = step % 16, bar = Math.floor(step / 16) % 4;
      if (step % 2 === 0) tone(mtof(BASS[(bar * 4 + (i >> 2)) % 16]), 0.18, 'triangle', 0.5, 0, musicGain);
      tone(mtof(ARP[(bar * 4 + i % 4) % 16] + (i >= 8 ? 12 : 0)), 0.07, 'square', 0.12, 0, musicGain);
      if (i % 4 === 0) tone(90, 0.05, 'sine', 0.4, 50, musicGain);
    }
    step++;
    musicTimer = setTimeout(tick, musicFast ? 95 : 125);
  };
  tick();
}
function musicOff() { clearTimeout(musicTimer); musicTimer = null; }

/* ---------------- UI helpers ---------------- */
let cur = 's-title', back = 's-menu';
function show(id) { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); cur = id; }
const toastQ = []; let toastBusy = false;
function toast(title, text, cls = '') { toastQ.push([title, text, cls]); if (!toastBusy) nextToast(); }
function nextToast() {
  const n = toastQ.shift(); if (!n) { toastBusy = false; return; }
  toastBusy = true; const t = document.createElement('div'); t.className = 'toast ' + n[2];
  t.innerHTML = (n[0] ? '<b>' + esc(n[0]) + '</b>' : '') + esc(n[1] || '');
  $('toasts').appendChild(t); setTimeout(() => { t.remove(); nextToast(); }, 2300);
}

/* ---------------- meta: ranks, missions, achievements ---------------- */
const rankOf = xp => { let r = 0; BR.RANK_XP.forEach((v, i) => { if (xp >= v) r = i; }); return r; };
function addXP(n) {
  const before = rankOf(SV.xp); SV.xp += Math.round(n); const after = rankOf(SV.xp);
  if (after > before) {
    toast('PROMOTED!', 'You are now a ' + BR.RANKS[after] + '.', 'gta');
    BR.COATS.filter(c => c.rank > before && c.rank <= after).forEach(c => setTimeout(() => toast('NEW LAB COAT', c.name + ' unlocked in the Wardrobe.'), 900));
  }
  save();
}
const ACH = {
  first:{n:'Determination', d:'Finish your first Rush'},
  over9000:{n:'It’s over 9000!', d:'Score more than 9000 in one run'},
  pacifist:{n:'Pacifist route', d:'Reach wave 4 in Infinite sparing every merchant'},
  haggler:{n:'Haggler', d:'Close a deal at 1.5x the first offer'},
  moodle:{n:'Moodle survivor', d:'Survive "Moodle is down" with no mistakes'},
  dex:{n:'Gotta sort ’em all', d:'Discover every item in the BioDex'},
  fever5:{n:'Super Saiyan', d:'Trigger FEVER 5 times in one run'},
  wave10:{n:'Graduated', d:'Reach wave 10 in Infinite'}
};
function unlock(id) {
  if (SV.ach[id]) return; SV.ach[id] = 1; save();
  toast('ACHIEVEMENT UNLOCKED', ACH[id].n); addXP(80);
}
function ensureMissions() {
  while (SV.missions.length < 3) {
    const used = SV.missions.map(m => m.k);
    const pool = BR.MISSIONS.map((m, i) => ({m, k: m.t + (m.m || '')})).filter(o => !used.includes(o.k));
    const o = pick(pool); const tier = Math.min(2, SV.tiers[o.k] || 0);
    SV.missions.push({k: o.k, t: o.m.t, m: o.m.m || null, n: o.m.n[tier], d: o.m.d.replace('{n}', o.m.n[tier]), p: 0});
  }
  save();
}
function missionProgress(stats) {
  let done = 0;
  SV.missions.forEach(ms => {
    let v = 0;
    if (ms.t === 'sortM') v = stats.perM[ms.m] || 0;
    else if (ms.t === 'combo') v = stats.bestCombo;
    else if (ms.t === 'eject') v = stats.ejected;
    else if (ms.t === 'wave') v = stats.mode === 'inf' ? stats.wave : 0;
    else if (ms.t === 'deal') v = Math.floor(stats.bestDeal || 0);
    else if (ms.t === 'fever') v = stats.feverCount;
    ms.p = Math.max(ms.p, v);
    if (ms.p >= ms.n && !ms.done) { ms.done = true; done++; SV.tiers[ms.k] = (SV.tiers[ms.k] || 0) + 1; }
  });
  if (done) {
    SV.missions.filter(m => m.done).forEach((m, i) => setTimeout(() => toast('MISSION PASSED!', 'RESPECT +  ·  ' + m.d, 'gta'), i * 1200));
    SV.missions = SV.missions.filter(m => !m.done); addXP(60 * done); ensureMissions();
  }
  save();
}

/* ---------------- canvas ---------------- */
const cv = $('cv'), cx = cv.getContext('2d');
let K = 2; // device pixels per logical pixel
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.min(innerWidth / W, innerHeight / H);
  K = Math.max(1, Math.floor(s * dpr));
  cv.width = W * K; cv.height = H * K;
  cv.style.width = (W * K / dpr) + 'px'; cv.style.height = (H * K / dpr) + 'px';
  cx.imageSmoothingEnabled = false;
}
addEventListener('resize', fit);
const FONT = (s, w = 600) => w + ' ' + s + 'px "Pixelify Sans", "Noto Kufi Arabic", sans-serif';
function text(str, x, y, size = 8, col = '#fff', align = 'left', w = 600, shadow = true) {
  cx.font = FONT(size, w); cx.textAlign = align; cx.textBaseline = 'top';
  if (shadow) { cx.fillStyle = '#000'; cx.fillText(str, x + 1, y + 1); }
  cx.fillStyle = col; cx.fillText(str, x, y);
}
const rect = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function box(x, y, w, h, fill, line = '#1a1020') { rect(x, y, w, h, line); rect(x + 1, y + 1, w - 2, h - 2, fill); }

/* ---------------- run state ---------------- */
let G = null, raf = 0, last = 0, paused = false;
function newRun(mode) {
  G = {mode, t: 0, time: 90, items: [], fly: [], parts: [], pops: [], score: 0, kd: 0, kdEarned: 0, combo: 0, bestCombo: 0,
    fever: 0, feverCount: 0, land: 0, landCap: 5, shields: 0, inv: {E: 0, F: 0, G: 0, D: 0}, sorted: 0, mistakes: 0, ejected: 0,
    perM: {E: 0, F: 0, G: 0, D: 0}, seen: 0, spawnT: 0.6, wave: 1, waveDone: 0, waveTarget: 20, upg: {}, event: null,
    shake: 0, flash: 0, flashCol: '#fff', press: [0, 0, 0, 0], jam: [0, 0, 0, 0], hint: !SV.runs, botN: 0, keepUsed: false,
    over9000: false, bestDeal: 0, spared: 0, sold: 0, waveMistakes: 0, banner: null, ended: false, phase: 'count', count: 3.2,
    charSpr: charSprite(SV.char, SV.coat), react: 0, reactType: ''};
  fit();
}
const up = id => G.upg[id] || 0;
function speed() {
  let v = G.mode === 'rush' ? 20 + 44 * Math.pow(G.t / 90, 1.1) : Math.min(100, 22 + G.wave * 6);
  if (G.hint && G.seen < 6) v = 14;
  if (G.event && G.event.speed) v *= G.event.speed;
  return v * Math.pow(0.88, up('slow'));
}
function interval() {
  if (G.hint && G.seen < 6) return 2.2;
  const base = G.mode === 'rush' ? 1.55 - 1.0 * Math.min(1, G.t / 85) : Math.max(0.5, 1.5 - G.wave * 0.09);
  return base / ((G.event && G.event.speed) || 1);
}
function chooseItem() {
  const early = G.seen < 5;
  let xChance = early ? 0 : (G.mode === 'rush' ? 0.06 + G.t / 90 * 0.06 : Math.min(0.16, 0.06 + G.wave * 0.01));
  const ev = G.event;
  if (ev && ev.id === 'canteen') xChance = 0.3;
  if (ev && ev.items && Math.random() < 0.55) return ITEM[pick(ev.items)];
  if (Math.random() < xChance) return pick(BR.ITEMS.filter(i => i.m === 'X'));
  let ms = BR.MORDER.slice();
  if (ev && ev.bias) for (const m in ev.bias) for (let i = 0; i < ev.bias[m]; i++) ms.push(m);
  const mm = pick(ms);
  let pool = BR.ITEMS.filter(i => i.m === mm);
  // gentle unlock curve: the first run starts with fewer types
  if (G.mode === 'rush' && G.t < 20) { const early = pool.filter(p => ['orange','shrimp','bread','whey','coffee','veg','machboos','grease','datepit','rice'].includes(p.id)); if (early.length) pool = early; }
  return pick(pool);
}
function spawn() {
  const def = chooseItem();
  const goldP = (def.m === 'X' ? 0 : 0.035) * (1 + up('gold'));
  const it = {def, x: CHUTE_X, y: TOP_Y - 8, gold: Math.random() < goldP && G.seen > 3, wob: rnd(0, 6), isNew: !SV.dex[def.id]};
  if (it.isNew) { SV.dex[def.id] = 1; save(); }
  G.items.push(it); G.seen++;
}
function lowest() { let b = null; for (const it of G.items) if (!b || it.y > b.y) b = it; return b; }

/* ---------------- actions ---------------- */
function machX(i) { return 2 + i * 44 + 22; }
function sortTo(mi) {
  if (!G || G.phase !== 'play') return;
  const it = lowest(); if (!it) return;
  G.press[mi] = 0.15; SFX.press();
  if (G.jam[mi] > 0) { pop(machX(mi), MACH_Y - 6, 'JAMMED!', '#e8413b'); return; }
  G.items.splice(G.items.indexOf(it), 1);
  const m = BR.MORDER[mi], def = it.def;
  G.fly.push({it, x: it.x, y: it.y, sx: it.x, sy: it.y, tx: machX(mi), ty: MACH_Y + 14, t: 0, mi});
  if (def.m === 'X') { G.jam[mi] = 1.6; mistake(it, 'JAMMED! ' + def.n.toUpperCase() + ' ISN’T FOOD'); return; }
  if (def.m !== m) { mistake(it, 'WRONG MACHINE'); pop(machX(BR.MORDER.indexOf(def.m)), MACH_Y - 8, '↓ HERE', '#ffd23f'); return; }
  good(it, mi);
}
function eject(it) {
  if (!G || G.phase !== 'play') return;
  G.items.splice(G.items.indexOf(it), 1);
  G.parts.push(...burst(it.x, it.y, '#b4b4c4', 10));
  G.fly.push({it, x: it.x, y: it.y, sx: it.x, sy: it.y, tx: it.x < 90 ? -20 : 200, ty: it.y - 40, t: 0, mi: -1});
  if (it.def.m === 'X') {
    G.ejected++; G.waveDone++; G.combo++; addCombo();
    const pts = Math.round(it.def.v * mult());
    G.score += pts; SFX.eject();
    pop(it.x, it.y - 10, it.def.n + ' was not food waste.', '#ffffff', 1.6, 6);
  } else mistake(it, 'THAT WAS FOOD!');
}
function mult() { return (1 + Math.min(3, Math.floor(G.combo / 5) * 0.5)) * (G.fever > 0 ? 2 : 1); }
function addCombo() {
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  if (G.mode === 'inf' && G.combo > 0 && G.combo % 10 === 0 && G.land > 0) { G.land--; pop(CHUTE_X, PIT_Y - 50, 'COMPOSTED! -1 LANDFILL', '#7ccf4a', 1.4, 7); }
  if (G.combo > 0 && G.combo % 15 === 0) {
    G.fever = 6 + 4 * up('fever'); G.feverCount++; SFX.fever(); musicFast = true;
    G.banner = {t: 1.4, a: 'FEVER!', b: 'POINTS x2'}; G.flash = 0.3; G.flashCol = '#ffd23f';
    if (G.feverCount >= 5) unlock('fever5');
  }
}
function good(it, mi) {
  const m = it.def.m;
  G.combo++; addCombo(); G.sorted++; G.perM[m]++; G.waveDone++;
  let pts = it.def.v * mult() * (1 + 0.5 * up(m));
  const ev = G.event; if (ev && ev.bonus) pts *= (ev.bonus[m] || ev.bonus.all || 1);
  if (it.gold) { pts *= 5; SFX.gold(); G.flash = 0.15; G.flashCol = '#fff6c0'; }
  pts = Math.round(pts); G.score += pts; G.inv[m] += it.gold ? 3 : 1;
  SV.sorted[it.def.id] = (SV.sorted[it.def.id] || 0) + 1;
  SFX.ok(G.combo); G.react = 0.4; G.reactType = 'yay';
  setTimeout(() => { if (!G) return; G.parts.push(...burst(machX(mi), MACH_Y + 10, BR.MACH[m].col, 12)); pop(machX(mi), MACH_Y - 4, it.def.p, BR.MACH[m].col, 1.1, 7); pop(machX(mi), MACH_Y - 14, '+' + pts, '#fff', 0.9, 8); }, 200);
  if (G.score > 9000 && !G.over9000) { G.over9000 = true; G.banner = {t: 1.8, a: 'IT’S OVER 9000!', b: 'score ' + G.score}; unlock('over9000'); }
  if (G.hint && G.seen <= 6) G.hintMsg = null;
  // sorting bot upgrade
  if (up('bot')) { G.botN++; if (G.botN >= Math.max(5, 13 - up('bot'))) { G.botN = 0; const n = lowest(); if (n && n.def.m !== 'X') { setTimeout(() => { if (G && G.items.includes(n) && G.phase === 'play') { pop(n.x + 20, n.y, 'BOT!', '#7fe0ff'); sortAuto(n); } }, 120); } } }
}
function sortAuto(n) { const mi = BR.MORDER.indexOf(n.def.m); G.items.splice(G.items.indexOf(n), 1); G.fly.push({it: n, x: n.x, y: n.y, sx: n.x, sy: n.y, tx: machX(mi), ty: MACH_Y + 14, t: 0, mi}); good(n, mi); }
function mistake(it, why) {
  G.mistakes++; G.waveMistakes++; G.waveDone++;
  G.shake = 0.25; G.flash = 0.2; G.flashCol = '#e8413b'; SFX.bad(); G.react = 0.5; G.reactType = 'oops';
  pop(CHUTE_X, PIT_Y - 30, why, '#ff6b62', 1.3, 7);
  if (G.mode === 'inf') {
    if (G.shields > 0) { G.shields--; pop(CHUTE_X, PIT_Y - 42, 'SHIELD!', '#7ccf4a'); }
    else { G.land++; if (G.land >= G.landCap) return gameOver(); }
  } else G.score = Math.max(0, G.score - 20);
  if (up('keep') && !G.keepUsed) { G.keepUsed = true; pop(20, 60, 'COMBO KEPT', '#7fe0ff'); } else G.combo = 0;
}
function pop(x, y, s, col = '#fff', life = 1, size = 8) { G.pops.push({x, y, s, col, life, t: 0, size}); }
function burst(x, y, col, n) { const a = []; for (let i = 0; i < n; i++) a.push({x, y, vx: rnd(-40, 40), vy: rnd(-70, -10), life: rnd(0.4, 0.8), t: 0, col, s: Math.random() < 0.5 ? 2 : 1}); return a; }

/* ---------------- input ---------------- */
function toLogical(e) { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H}; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); if (!G || paused) return;
  if (G.phase === 'count') return;
  const p = toLogical(e);
  if (p.y >= MACH_Y - 6) { sortTo(clamp(Math.floor((p.x - 2) / 44), 0, 3)); return; }
  // tap an item to eject it (generous hitbox)
  let best = null, bd = 18;
  for (const it of G.items) { const d = Math.hypot(it.x - p.x, it.y - p.y); if (d < bd) { bd = d; best = it; } }
  if (best) eject(best);
});
addEventListener('keydown', e => {
  if (!G || cur !== 's-game' || paused) return;
  const k = {'1': 0, '2': 1, '3': 2, '4': 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3}[e.key];
  if (k !== undefined) { e.preventDefault(); sortTo(k); }
  if (e.key === ' ' || e.key === 'x') { e.preventDefault(); const it = lowest(); if (it) eject(it); }
  if (e.key === 'Escape') pause(true);
});

/* ---------------- loop ---------------- */
function loop(ts) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (!G || paused) return;
  update(dt); render();
}
function update(dt) {
  if (G.phase === 'count') { G.count -= dt; if (G.count <= 0) { G.phase = 'play'; } return; }
  if (G.phase !== 'play') { stepFx(dt); return; }
  G.t += dt;
  if (G.mode === 'rush') { G.time = Math.max(0, 90 - G.t); if (G.time <= 0) return endRush(); }
  G.spawnT -= dt;
  const last = G.items[G.items.length - 1];
  if (G.spawnT <= 0 && (!last || last.y > TOP_Y + 14)) {
    if (G.mode === 'inf' && G.waveDone + G.items.length >= G.waveTarget) { if (!G.items.length && !G.fly.length) return endWave(); }
    else { spawn(); G.spawnT = interval(); }
  }
  const v = speed();
  for (const it of G.items.slice()) {
    it.y += v * dt; it.wob += dt * 6;
    if (it.y >= PIT_Y) {
      G.items.splice(G.items.indexOf(it), 1);
      G.parts.push(...burst(it.x, PIT_Y, '#6b5a3a', 8));
      if (it.def.m === 'X') mistake(it, it.def.n.toUpperCase() + ' CONTAMINATED THE BATCH');
      else mistake(it, 'LOST TO LANDFILL');
      if (G.ended) return;
    }
  }
  if (G.fever > 0) { G.fever -= dt; if (G.fever <= 0) musicFast = false; }
  if (G.hint && G.seen <= 6) { const it = lowest(); G.hintM = it ? it.def.m : null; } else G.hintM = null;
  stepFx(dt);
}
function stepFx(dt) {
  for (const f of G.fly.slice()) { f.t += dt / 0.22; const t = Math.min(1, f.t); f.x = f.sx + (f.tx - f.sx) * t; f.y = f.sy + (f.ty - f.sy) * t - Math.sin(t * Math.PI) * 30; if (f.t >= 1) G.fly.splice(G.fly.indexOf(f), 1); }
  for (const p of G.parts.slice()) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; if (p.t > p.life) G.parts.splice(G.parts.indexOf(p), 1); }
  for (const p of G.pops.slice()) { p.t += dt; p.y -= 14 * dt; if (p.t > p.life) G.pops.splice(G.pops.indexOf(p), 1); }
  G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt); G.react = Math.max(0, G.react - dt);
  for (let i = 0; i < 4; i++) { G.press[i] = Math.max(0, G.press[i] - dt); G.jam[i] = Math.max(0, G.jam[i] - dt); }
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
}

/* ---------------- render ---------------- */
function render() {
  cx.setTransform(K, 0, 0, K, 0, 0); cx.imageSmoothingEnabled = false;
  const sh = G.shake > 0 ? Math.round(rnd(-2, 2)) : 0;
  cx.save(); cx.translate(sh, sh ? Math.round(rnd(-2, 2)) : 0);
  drawBG(); drawChute(); drawMachines(); drawItems(); drawChar(); drawFx();
  cx.restore();
  drawHUD();
  if (G.event && G.event.drowsy) { const a = 0.35 + 0.25 * Math.sin(G.t * 1.7); const g = cx.createRadialGradient(90, 160, 40, 90, 160, 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a + ')'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  if (G.flash > 0) { cx.globalAlpha = G.flash * 1.5; rect(0, 0, W, H, G.flashCol); cx.globalAlpha = 1; }
  if (G.phase === 'count') { rect(0, 120, W, 60, 'rgba(0,0,0,.6)'); const n = Math.ceil(G.count - 0.2); text(n > 0 ? String(n) : 'SORT!', 90, 128, 36, n > 0 ? '#fff' : '#ff8c1a', 'center', 700); if (G.hint) text('Tap the machine at the bottom', 90, 168, 7, '#ffd23f', 'center'); }
  if (G.banner) { const b = G.banner; rect(0, 132, W, 46, 'rgba(0,0,0,.75)'); rect(0, 132, W, 2, '#ffd23f'); rect(0, 176, W, 2, '#ffd23f'); text(b.a, 90, 138, b.a.length > 14 ? 13 : 18, '#ffd23f', 'center', 700); text(b.b, 90, 162, 7, '#fff', 'center'); }
}
function drawBG() {
  const fever = G.fever > 0;
  rect(0, 0, W, H, fever ? '#3a2a10' : '#151227');
  // tiled lab wall
  for (let y = 30; y < MACH_Y; y += 16) for (let x = (y / 16) % 2 ? 0 : 8; x < W; x += 16) rect(x, y, 15, 15, fever ? '#4a3614' : '#1c1834');
  // shelves with flasks
  for (const sx of [6, 142]) {
    rect(sx, 70, 32, 3, '#5a3418'); rect(sx, 120, 32, 3, '#5a3418');
    const cols = sx < 90 ? ['#7ccf4a', '#ff9eb0', '#7fe0ff'] : ['#ffd23f', '#a05ad8', '#ff8c1a'];
    cols.forEach((c, i) => { const fx = sx + 3 + i * 10, b = Math.sin(G.t * 2 + i + sx) > 0.6 ? 1 : 0; rect(fx + 2, 58 - b, 3, 4, '#c8c8d8'); rect(fx, 62, 7, 8, '#c8c8d8'); rect(fx + 1, 65, 5, 5, c); });
    rect(sx + 4, 108, 8, 12, '#2a9a8a'); rect(sx + 16, 104, 10, 16, '#b4b4c4'); rect(sx + 18, 106, 6, 6, '#7fe0ff');
  }
  // inventory jars (right side, lower)
  BR.MORDER.forEach((m, i) => {
    const x = 146 + (i % 2) * 16, y = 150 + Math.floor(i / 2) * 26, n = G.inv[m];
    rect(x, y, 13, 20, '#c8c8d8'); rect(x + 1, y + 1, 11, 18, '#0b0916');
    const h = Math.min(17, Math.ceil(n / 2)); rect(x + 1, y + 19 - h, 11, h, BR.MACH[m].col);
    text(String(n), x + 6, y + 21, 6, '#fff', 'center');
  });
  text('STOCK', 160, 140, 6, '#a79fc8', 'center');
}
function drawChute() {
  rect(CHUTE_X - 18, TOP_Y - 14, 36, 10, '#5d5d72'); rect(CHUTE_X - 16, TOP_Y - 12, 32, 6, '#b4b4c4');
  rect(CHUTE_X - 14, TOP_Y - 4, 2, PIT_Y - TOP_Y, '#3d3366'); rect(CHUTE_X + 12, TOP_Y - 4, 2, PIT_Y - TOP_Y, '#3d3366');
  for (let y = TOP_Y; y < PIT_Y; y += 10) rect(CHUTE_X - 12, y + ((G.t * speed()) % 10), 24, 1, 'rgba(255,255,255,.05)');
  // landfill pit
  rect(CHUTE_X - 22, PIT_Y, 44, 14, '#2a1f14'); rect(CHUTE_X - 20, PIT_Y + 2, 40, 10, '#120c08');
  for (let i = 0; i < 3; i++) { const fx = CHUTE_X - 12 + i * 10 + Math.sin(G.t * 5 + i) * 3, fy = PIT_Y - 2 + Math.cos(G.t * 7 + i) * 2; rect(fx, fy, 1, 1, '#000'); }
  text('LANDFILL', CHUTE_X, PIT_Y + 4, 5, '#6b5a3a', 'center', 600, false);
}
function drawMachines() {
  const hide = G.event && G.event.hide;
  BR.MORDER.forEach((m, i) => {
    const M = BR.MACH[m], x = 2 + i * 44, p = G.press[i] > 0 ? 2 : 0, y = MACH_Y + p, jam = G.jam[i] > 0;
    box(x, y, 42, 62 - p, jam ? '#3a1414' : '#2b2440');
    rect(x + 2, y + 2, 38, 8, hide ? '#5d5d72' : M.col); rect(x + 2, y + 9, 38, 1, hide ? '#3d3d52' : M.dark);
    text(hide ? '???' : M.n, x + 21, y + 2, 6, '#1a1020', 'center', 700, false);
    const t = G.t, ix = x + 21, iy = y + 26;
    if (m === 'E') { rect(ix - 3, iy - 12, 6, 6, '#c8c8d8'); rect(ix - 8, iy - 6, 16, 14, '#c8c8d8'); rect(ix - 7, iy - 2, 14, 9, '#7ccf4a'); const d = (t * 30) % 14; rect(ix - 1, iy + 8 + d, 2, 2, '#7ccf4a'); }
    if (m === 'F') { rect(ix - 9, iy - 12, 18, 22, '#b4b4c4'); rect(ix - 7, iy - 10, 14, 18, '#ffd23f'); for (let b = 0; b < 3; b++) { const by = iy + 6 - ((t * 20 + b * 7) % 18); rect(ix - 5 + b * 4, by, 2, 2, '#fff6c0'); } }
    if (m === 'G') { rect(ix - 10, iy + 2, 20, 6, '#5a3418'); rect(ix - 7, iy - 8, 8, 5, '#ff9eb0'); rect(ix - 5, iy - 3, 3, 5, '#f4f2ee'); rect(ix + 1, iy - 4, 7, 4, '#d4607a'); rect(ix + 3, iy, 3, 3, '#f4f2ee'); const wx = Math.round(Math.sin(t * 3) * 3); rect(ix - 4 + wx, iy + 3, 6, 2, '#fff3d6'); }
    if (m === 'D') { rect(ix - 10, iy - 6, 20, 14, '#2f6fd0'); rect(ix - 8, iy - 10, 16, 5, '#2f6fd0'); rect(ix - 6, iy - 12, 12, 3, '#7fe0ff'); const fl = Math.sin(t * 18) > 0 ? 1 : 0; rect(ix - 2, iy + 9, 4, 3 + fl, '#ff8c1a'); rect(ix - 1, iy + 9, 2, 2 + fl, '#ffd23f'); }
    if (!hide) text(M.ar, x + 21, y + 41, 6, '#a79fc8', 'center', 500, false);
    text(String(i + 1), x + 4, y + 52, 5, '#5d5d72', 'left', 600, false);
    if (jam) text('JAMMED', x + 21, y + 50, 6, '#e8413b', 'center', 700);
    if (G.hintM === m && Math.sin(G.t * 10) > 0) { cx.strokeStyle = '#ffd23f'; cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, 40, 60 - p); text('▼', x + 21, y - 10, 8, '#ffd23f', 'center'); }
  });
}
function drawItem(it, x, y) {
  const spr = it.gold ? GOLDSPR[it.def.id] : ISPR[it.def.id];
  const s = 2, w = spr.width * s, h = spr.height * s;
  cx.drawImage(spr, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  if (it.gold && Math.sin(G.t * 12 + x) > 0.3) { rect(x - w / 2 - 2, y - h / 2, 2, 2, '#fff'); rect(x + w / 2, y + h / 2 - 4, 2, 2, '#fff'); }
}
function drawItems() {
  const low = lowest();
  for (const it of G.items) {
    const x = it.x + Math.sin(it.wob) * 1.2;
    drawItem(it, x, it.y);
    if (it === low) {
      const red = it.def.m === 'X';
      const tip = G.hint && G.seen <= 6 && !red ? ' → ' + BR.MACH[it.def.m].n : '';
      cx.font = FONT(7, 700); const label = it.def.n + tip, lw = cx.measureText(label).width + 8, lx = x - lw / 2, ly = it.y + 14;
      rect(lx, ly, lw, 11, red ? '#5a1414' : 'rgba(0,0,0,.7)'); text(label, x, ly + 2, 7, red ? '#ff9e9e' : '#fff', 'center', 700, false);
      if (red) text('TAP IT!', x, ly + 13, 6, '#ff6b62', 'center', 700);
      if (it.isNew) text('NEW!', x + 14, it.y - 16, 6, '#ffd23f', 'left', 700);
    }
  }
  for (const f of G.fly) { const k = 1 - Math.min(1, f.t) * 0.5; cx.save(); cx.translate(f.x, f.y); cx.scale(k, k); drawItem(f.it, 0, 0); cx.restore(); }
}
function drawChar() {
  const s = G.charSpr, jump = G.react > 0 && G.reactType === 'yay' ? -Math.round(Math.sin((0.4 - G.react) / 0.4 * Math.PI) * 6) : 0;
  const bob = Math.floor(G.t * 2) % 2;
  const x = 8, y = 186 + jump + bob;
  cx.drawImage(s, x, y, 32, 44);
  if (G.reactType === 'oops' && G.react > 0) { text('!', x + 30, y - 4, 10, '#e8413b', 'left', 700); rect(x + 28, y + 6, 2, 3, '#7fe0ff'); }
  if (G.fever > 0) { for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2; rect(x + 16 + Math.cos(a) * 18, y + 22 + Math.sin(a) * 22, 2, 2, '#ffd23f'); } }
}
function drawFx() {
  for (const p of G.parts) { cx.globalAlpha = 1 - p.t / p.life; rect(p.x, p.y, p.s, p.s, p.col); }
  cx.globalAlpha = 1;
  for (const p of G.pops) { cx.globalAlpha = Math.min(1, (p.life - p.t) * 3); text(p.s, clamp(p.x, 30, 150), p.y, p.size, p.col, 'center', 700); }
  cx.globalAlpha = 1;
}
function drawHUD() {
  rect(0, 0, W, 30, 'rgba(10,8,20,.92)'); rect(0, 30, W, 1, '#3d3366');
  text(String(G.score), 6, 3, 13, '#fff', 'left', 700);
  text(G.kdEarned ? G.kd.toFixed(1) + ' KD' : 'SCORE', 6, 18, 6, '#a79fc8');
  const m = mult();
  if (G.combo > 1) text(G.combo + ' COMBO  x' + m, 90, 5, 8, G.fever > 0 ? '#ffd23f' : '#7ccf4a', 'center', 700);
  if (G.mode === 'rush') {
    const t = Math.ceil(G.time); text(String(t), 150, 3, 13, t <= 10 && Math.sin(G.t * 12) > 0 ? '#e8413b' : '#fff', 'right', 700);
    rect(60, 20, 60, 4, '#2b2440'); rect(60, 20, 60 * G.time / 90, 4, G.time < 15 ? '#e8413b' : '#ff8c1a');
  } else {
    text('WAVE ' + G.wave, 150, 4, 8, '#fff', 'right', 700);
    text('LANDFILL', 60, 17, 5, '#a79fc8', 'right');
    for (let i = 0; i < G.landCap; i++) rect(64 + i * 9, 17, 7, 7, i < G.land ? '#8f1f2a' : '#2b2440');
    for (let i = 0; i < G.shields; i++) rect(64 + G.landCap * 9 + i * 6, 18, 4, 5, '#7ccf4a');
    if (G.event) text(G.event.n, 150, 16, 5, '#ffd23f', 'right');
  }
  if (G.fever > 0) text('FEVER ' + G.fever.toFixed(1), 90, 15, 7, '#ffd23f', 'center', 700);
}

/* ---------------- flow: rush ---------------- */
function startRun(mode) {
  newRun(mode); paused = false; show('s-game'); audio(); musicOn(); musicFast = false;
  if (mode === 'inf') { G.landCap = 6; G.waveTarget = 18; G.banner = {t: 2, a: 'WAVE 1', b: '10 combo = compost 1 landfill slot'}; }
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
}
function endRush() {
  G.phase = 'end'; G.items = []; musicFast = false;
  G.banner = {t: 1.6, a: 'TIME!', b: 'The co-op wants to buy everything'};
  const total = G.inv.E + G.inv.F + G.inv.G + G.inv.D;
  setTimeout(() => {
    if (total > 0) negotiate(BR.MERCHANTS[0], {all: true, qty: total, mult: 1}, () => finish());
    else finish();
  }, 1700);
}

/* ---------------- flow: infinite ---------------- */
function endWave() {
  G.phase = 'between'; G.land = Math.max(0, G.land - 1);
  if (G.event && G.event.id === 'moodle' && G.waveMistakes === 0) unlock('moodle');
  G.banner = {t: 1.4, a: 'WAVE ' + G.wave + ' CLEAR', b: 'A merchant is coming...'};
  SFX.coin();
  setTimeout(() => {
    const cats = BR.MORDER.filter(m => G.inv[m] > 0).sort((a, b) => G.inv[b] - G.inv[a]);
    if (!cats.length) return shop();
    const want = cats[0];
    const opts = BR.MERCHANTS.filter(m => m.want === want && m.id !== 'coop'); const mer = opts.length ? pick(opts) : BR.MERCHANTS[0];
    negotiate(mer, {cat: want, qty: G.inv[want], mult: 1 + G.wave * 0.04}, () => shop());
  }, 1500);
}
function nextWave() {
  G.wave++; G.waveDone = 0; G.waveMistakes = 0; G.keepUsed = false; G.waveTarget = 18 + G.wave * 4;
  G.event = (G.wave >= 3 && G.wave % 2 === 1) ? pick(BR.EVENTS) : null;
  if (G.wave >= 10) unlock('wave10');
  if (G.wave >= 4 && G.sold === 0 && G.spared >= 3) unlock('pacifist');
  G.banner = G.event ? {t: 2.4, a: G.event.n, b: G.event.sub} : {t: 1.6, a: 'WAVE ' + G.wave, b: 'Faster. Hungrier.'};
  G.phase = 'count'; G.count = 2.2; G.spawnT = 0.8; show('s-game'); last = performance.now();
}
function gameOver() {
  if (G.ended) return; G.ended = true; G.phase = 'end'; SFX.over(); musicOff();
  const d = document.createElement('div'); d.className = 'dead'; d.innerHTML = '<div>LANDFILL FULL</div>';
  $('s-game').appendChild(d);
  setTimeout(() => { d.remove(); finish(); }, 2800);
}

/* ---------------- shop ---------------- */
let shopCards = [], firstShop = false;
function shop() {
  show('s-shop'); firstShop = !SV.ach.zelda;
  if (firstShop) { SV.ach.zelda = 1; save(); setTimeout(() => toast('OLD MAN IN THE LAB', 'It’s dangerous to go alone! Take this. (first one is free)'), 200); }
  rollShop(); renderShop();
}
function rollShop() {
  const pool = BR.UPGRADES.filter(u => !(u.id === 'clean' && G.land === 0));
  shopCards = []; while (shopCards.length < 3) { const u = pick(pool); if (!shopCards.includes(u)) shopCards.push(u); }
}
const costOf = u => Math.round(u.c * (1 + 0.6 * up(u.id)));
function renderShop() {
  $('sh-kd').textContent = 'You have ' + G.kd.toFixed(1) + ' KD';
  $('sh-cards').innerHTML = shopCards.map((u, i) => {
    const free = firstShop, c = free ? 0 : costOf(u);
    return '<button class="card' + (free ? ' free' : '') + '" data-i="' + i + '"' + (!free && G.kd < c ? ' disabled' : '') + '><div><b>' + esc(u.n) + (up(u.id) ? ' Lv' + (up(u.id) + 1) : '') + '</b><span>' + esc(u.d) + '</span></div><span class="pr">' + (free ? 'FREE' : c + ' KD') + '</span></button>';
  }).join('');
  $('b-reroll').disabled = G.kd < 1;
  const mine = Object.keys(G.upg).map(id => BR.UPGRADES.find(u => u.id === id).n + ' ' + G.upg[id]).join(' · ');
  $('sh-mine').textContent = mine ? 'Owned: ' + mine : 'Spend KD from your deals on lab upgrades.';
}
$('sh-cards').addEventListener('click', e => {
  const b = e.target.closest('.card'); if (!b || b.disabled) return;
  const u = shopCards[+b.dataset.i], c = firstShop ? 0 : costOf(u);
  if (G.kd < c) return;
  G.kd -= c; firstShop = false; G.upg[u.id] = (G.upg[u.id] || 0) + 1; SFX.coin();
  if (u.id === 'shield') G.shields++;
  if (u.id === 'clean') G.land = Math.max(0, G.land - 2);
  if (u.id === 'cap') G.landCap++;
  shopCards.splice(+b.dataset.i, 1); renderShop();
});
$('b-reroll').onclick = () => { if (G.kd < 1) return; G.kd -= 1; rollShop(); renderShop(); };
$('b-next').onclick = () => nextWave();

/* ---------------- negotiation (encounter) ---------------- */
let N = null;
function negotiate(mer, o, done) {
  const sales = up('sales');
  N = {mer, o, done, price: +(mer.price * o.mult * rnd(0.92, 1.02) * (1 + 0.1 * sales)).toFixed(2), maxP: mer.price * o.mult * mer.tol * (1 + 0.1 * sales),
       pat: mer.pat + sales, maxPat: mer.pat + sales, used: {}, start: 0, busy: false};
  N.start = N.price;
  show('s-talk'); drawTo($('tk-cv'), mkSprite(overlay(BR.CHARS[mer.base].rows, mer.acc)));
  $('tk-n').textContent = mer.name; $('tk-t').textContent = mer.title;
  const what = o.all ? 'everything' : BR.MACH[o.cat].prod;
  type((o.all ? '* الجمعية تبي كل اللي عندك! ' + o.qty + ' وحدة. أعطيك ' + N.price.toFixed(2) + ' د.ك للوحدة.' : mer.intro.replace('{p}', N.price.toFixed(2) + ' KD')) + '\n* (' + o.qty + ' units of ' + what + ')', mainBtns);
  talkHUD();
}
function talkHUD() {
  $('tk-pat').textContent = '♥'.repeat(Math.max(0, N.pat)) + '♡'.repeat(Math.max(0, N.maxPat - N.pat));
  $('tk-price').textContent = N.price.toFixed(2) + ' KD × ' + N.o.qty + ' = ' + (N.price * N.o.qty).toFixed(1) + ' KD';
}
let typeTimer = 0;
function type(str, then) {
  clearInterval(typeTimer); const el = $('tk-txt'); el.textContent = ''; $('tk-btns').innerHTML = '';
  let i = 0; const chars = Array.from(str);
  const finish = () => { clearInterval(typeTimer); el.textContent = str; el.onclick = null; then && then(); };
  el.parentElement.onclick = () => { if (i < chars.length) { i = chars.length; finish(); } };
  typeTimer = setInterval(() => { el.textContent += chars[i]; if (chars[i] !== ' ' && i % 2 === 0) SFX.blip(); i++; if (i >= chars.length) finish(); }, 28);
}
function btns(list) {
  $('tk-btns').innerHTML = list.map((b, i) => '<button data-i="' + i + '"' + (b.dis ? ' disabled' : '') + (b.wide ? ' class="wide"' : '') + '>' + esc(b.l) + (b.ar ? '<small>' + esc(b.ar) + '</small>' : '') + '</button>').join('');
  $('tk-btns').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || N.busy) return; SFX.press(); list[+b.dataset.i].fn(); };
  const f = $('tk-btns').querySelector('button:not([disabled])'); f && f.focus({preventScroll: true});
}
function mainBtns() {
  btns([
    {l: '⚔ OFFER', ar: 'فاوض', fn: offerBtns},
    {l: '✳ ACT', ar: 'سوالف', fn: actBtns},
    {l: '✔ SELL', ar: 'بيع', fn: sell},
    {l: '✖ SPARE', ar: 'خلّه يروح', fn: spare}
  ]);
}
function offerBtns() {
  btns([
    {l: '+10%', ar: 'زيد شوي', fn: () => offer(0.1)},
    {l: '+30%', ar: 'لا والله خسران', fn: () => offer(0.3)},
    {l: '+60%', ar: 'آخر سعر وعلى راسي', fn: () => offer(0.6)},
    {l: 'BACK', fn: mainBtns}
  ]);
}
function actBtns() {
  const m = N.mer, acts = [{l: 'Check', ar: 'تفحّص', fx: 'check'}].concat(m.acts);
  btns(acts.map((a, i) => ({l: a.l, ar: a.ar, dis: N.used[i], fn: () => act(a, i)})).concat([{l: 'BACK', fn: mainBtns}]));
}
function act(a, i) {
  N.used[i] = 1;
  if (a.fx === 'check') {
    const mood = N.price < N.maxP * 0.8 ? 'Looks like there’s room to haggle.' : N.price < N.maxP ? 'He’s close to his limit.' : 'He’s at his limit. Sell or spare.';
    return type('* ' + N.mer.name.toUpperCase() + ' – ATK 0 DEF 99\n* Patience: ' + N.pat + '. ' + mood, mainBtns);
  }
  if (a.fx === 'pat') N.pat = Math.min(N.maxPat + 1, N.pat + 1), N.maxPat = Math.max(N.maxPat, N.pat);
  if (a.fx === 'tol') N.maxP *= 1.15;
  if (a.fx === 'price') N.price = +(N.price * 1.12).toFixed(2);
  talkHUD(); type(a.line, mainBtns);
}
function offer(k) {
  const np = +(N.price * (1 + k)).toFixed(2);
  const p = np <= N.maxP ? 0.85 : np <= N.maxP * 1.15 ? 0.35 : 0.08;
  if (Math.random() < p) { N.price = np; SFX.coin(); talkHUD(); type(N.mer.ok + '\n* New price: ' + np.toFixed(2) + ' KD', mainBtns); }
  else {
    N.pat -= k >= 0.6 ? 2 : 1; SFX.bad(); talkHUD();
    if (N.pat <= 0) { type(N.mer.fail + '\n' + N.mer.leave, () => btns([{l: 'CONTINUE', wide: true, fn: () => closeTalk(0)}])); }
    else type(N.mer.fail, mainBtns);
  }
}
function sell() {
  const kd = N.price * N.o.qty;
  if (N.price >= N.start * 1.5) unlock('haggler');
  G.bestDeal = Math.max(G.bestDeal, kd); G.sold++;
  SFX.coin(); setTimeout(SFX.coin, 120);
  type(N.mer.deal + '\n* You earned ' + kd.toFixed(1) + ' KD.', () => btns([{l: 'CONTINUE', wide: true, fn: () => closeTalk(kd)}]));
}
function spare() {
  G.spared++;
  type('* You spared ' + N.mer.name + '.\n* You keep your stock for the next buyer.', () => btns([{l: 'CONTINUE', wide: true, fn: () => closeTalk(-1)}]));
}
function closeTalk(kd) {
  const o = N.o, done = N.done;
  if (kd > 0) {
    G.kd += kd; G.kdEarned += kd;
    if (o.all) G.inv = {E: 0, F: 0, G: 0, D: 0}; else G.inv[o.cat] = 0;
  } else if (kd === 0 && !o.all) G.inv[o.cat] = Math.floor(G.inv[o.cat] / 2); // he left; half of it spoiled
  N = null; done();
}

/* ---------------- results & leaderboard ---------------- */
function runTitle(s) { return s >= 9000 ? 'Biorefinery Boss' : s >= 6000 ? 'Upcycling Legend' : s >= 4000 ? 'Circular Economist' : s >= 2500 ? 'Enzyme Whisperer' : s >= 1200 ? 'Compost Captain' : s >= 500 ? 'Peel Rookie' : 'Landfill Survivor'; }
function finish() {
  cancelAnimationFrame(raf); musicOff(); musicFast = false;
  const final = G.score + Math.round(G.kdEarned * 20);
  const firstRush = G.mode === 'rush' && !SV.rushDone;
  SV.runs++;
  if (G.mode === 'rush') { SV.rushDone = true; SV.bestRush = Math.max(SV.bestRush, final); unlock('first'); }
  else { SV.bestInf = Math.max(SV.bestInf, final); SV.bestWave = Math.max(SV.bestWave, G.wave); }
  const acc = G.sorted + G.mistakes ? Math.round(100 * G.sorted / (G.sorted + G.mistakes)) : 0;
  addXP(final / 60);
  missionProgress({perM: G.perM, bestCombo: G.bestCombo, ejected: G.ejected, wave: G.wave, mode: G.mode, bestDeal: G.bestDeal, feverCount: G.feverCount});
  if (BR.ITEMS.every(i => SV.dex[i.id])) unlock('dex');
  save();
  show('s-res');
  $('r-mode').textContent = G.mode === 'rush' ? 'RUSH 90' : 'INFINITE · WAVE ' + G.wave;
  $('r-name').textContent = SV.name;
  $('r-title').textContent = runTitle(final);
  $('r-stats').innerHTML = [[G.sorted, 'sorted'], [acc + '%', 'accuracy'], [G.bestCombo, 'best combo'], [G.score, 'sort points'], [G.kdEarned.toFixed(1), 'KD earned'], [G.ejected, 'ejected']].map(s => '<div><b>' + esc(s[0]) + '</b><span>' + s[1] + '</span></div>').join('');
  let n = 0; const el = $('r-score'), stepN = Math.max(1, Math.round(final / 40));
  const ct = setInterval(() => { n = Math.min(final, n + stepN); el.textContent = n; if (n % 3 === 0) SFX.blip(); if (n >= final) clearInterval(ct); }, 30);
  $('r-unlock').classList.toggle('hidden', !firstRush);
  $('b-r-inf').textContent = G.mode === 'inf' ? 'PLAY INFINITE AGAIN' : 'PLAY INFINITE';
  $('b-r-again').textContent = 'PLAY RUSH 90';
  const best = G.mode === 'rush' ? SV.bestRush : SV.bestInf;
  $('r-net').textContent = final >= best && SV.runs > 1 ? 'NEW RECORD · GG' : 'Best: ' + best;
  submit({mode: G.mode, score: final, sorted: G.sorted, acc, combo: G.bestCombo, wave: G.wave, kd: +G.kdEarned.toFixed(1)});
}
function submit(r) {
  const url = window.BR_API;
  if (!url) { $('r-net').textContent += ' · (offline: leaderboard not set up)'; return; }
  const body = JSON.stringify(Object.assign({name: SV.name, char: SV.char, device: SV.device}, r));
  $('r-net').textContent += ' · sending score...';
  fetch(url, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body})
    .then(() => { $('r-net').textContent = $('r-net').textContent.replace(' · sending score...', ' · score sent to the leaderboard ✓'); })
    .catch(() => { $('r-net').textContent = $('r-net').textContent.replace(' · sending score...', ' · could not send (no internet?)'); });
}

/* ---------------- menus ---------------- */
function renderMenu() {
  ensureMissions();
  drawTo($('me-cv'), charSprite(SV.char, SV.coat));
  const r = rankOf(SV.xp), nx = BR.RANK_XP[r + 1];
  $('me-n').textContent = SV.name; $('me-r').textContent = BR.RANKS[r] + (nx ? ' · ' + SV.xp + '/' + nx + ' XP' : ' · max rank');
  $('me-xp').style.width = nx ? (100 * (SV.xp - BR.RANK_XP[r]) / (nx - BR.RANK_XP[r])) + '%' : '100%';
  $('rush-best').textContent = SV.bestRush ? 'Best ' + SV.bestRush : '';
  $('b-inf').disabled = !SV.rushDone;
  $('inf-sub').textContent = SV.rushDone ? 'Take the red pill · endless waves, merchants, upgrades' : 'Locked · finish one Rush first';
  $('inf-best').textContent = SV.bestInf ? 'Best ' + SV.bestInf + ' · wave ' + SV.bestWave : '';
  $('b-snd').textContent = 'SOUND: ' + (SV.muted ? 'OFF' : 'ON');
  show('s-menu');
}
let pickChar = SV.char;
function renderCreate() {
  $('chars').innerHTML = Object.keys(BR.CHARS).map(k => '<button class="ch' + (k === pickChar ? ' sel' : '') + '" data-k="' + k + '"><canvas></canvas><span class="ar">' + esc(BR.CHARS[k].ar) + '</span></button>').join('');
  $('chars').querySelectorAll('.ch').forEach(b => drawTo(b.querySelector('canvas'), charSprite(b.dataset.k, SV.coat)));
  $('nm').value = SV.name; show('s-create');
}
$('chars').addEventListener('click', e => { const b = e.target.closest('.ch'); if (!b) return; pickChar = b.dataset.k; SFX.press(); renderCreate(); });
$('b-create').onclick = () => {
  const n = $('nm').value.trim().replace(/\s+/g, ' ');
  if (n.length < 2) { $('nm-err').textContent = 'Type at least 2 letters (it shows on the leaderboard).'; return; }
  $('nm-err').textContent = ''; SV.name = n; SV.char = pickChar; save();
  if (!SV.rushDone) startRun('rush'); else renderMenu();
};
$('nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('b-create').click(); });
$('b-start').onclick = () => { audio(); SFX.fever(); if (!SV.name) renderCreate(); else if (!SV.rushDone) renderCreate(); else renderMenu(); };
$('b-rush').onclick = () => startRun('rush');
$('b-inf').onclick = () => { if (SV.rushDone) startRun('inf'); };
$('b-r-inf').onclick = () => startRun('inf');
$('b-r-again').onclick = () => startRun('rush');
$('b-r-games').onclick = () => { back = 's-res'; renderGames(); };
$('b-r-menu').onclick = renderMenu;
$('b-edit').onclick = renderCreate;
$('b-snd').onclick = () => { SV.muted = !SV.muted; save(); if (master) master.gain.value = SV.muted ? 0 : 0.5; renderMenu(); };
$('b-games').onclick = () => { back = 's-menu'; renderGames(); };
$('b-dex').onclick = renderDex; $('b-mis').onclick = renderMis; $('b-ward').onclick = renderWard;
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => back === 's-res' ? (show('s-res'), back = 's-menu') : renderMenu());
function renderDex() {
  const n = BR.ITEMS.filter(i => SV.dex[i.id]).length;
  $('dex-c').textContent = n + ' / ' + BR.ITEMS.length + ' discovered · gotta sort ’em all';
  $('dex').innerHTML = BR.ITEMS.map(i => '<button class="' + (SV.dex[i.id] ? '' : 'no') + '" data-id="' + i.id + '" aria-label="' + esc(SV.dex[i.id] ? i.n : 'Unknown') + '"><canvas></canvas></button>').join('');
  $('dex').querySelectorAll('button').forEach(b => drawTo(b.querySelector('canvas'), ISPR[b.dataset.id]));
  $('dex-f').textContent = 'Tap an item to read about it.';
  show('s-dex');
}
$('dex').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const i = ITEM[b.dataset.id];
  $('dex').querySelectorAll('button').forEach(x => x.classList.toggle('cur', x === b));
  if (!SV.dex[i.id]) { $('dex-f').textContent = '??? — keep playing to discover it.'; return; }
  const M = BR.MACH[i.m];
  $('dex-f').innerHTML = '<b>' + esc(i.n) + '</b> <span class="ar">' + esc(i.ar) + '</span><br>' + (M ? '→ ' + esc(M.n) + ' → ' + esc(i.p) : '→ EJECT IT') + '<br>' + esc(i.f) + (SV.sorted[i.id] ? '<br><small>Sorted ' + SV.sorted[i.id] + ' times</small>' : '');
});
function renderMis() {
  ensureMissions();
  $('mis').innerHTML = SV.missions.map(m => '<div class="mis"><p>' + esc(m.d) + '</p><div class="bar"><i style="width:' + Math.min(100, 100 * m.p / m.n) + '%"></i></div></div>').join('');
  $('ach').innerHTML = Object.keys(ACH).map(k => '<div class="ach' + (SV.ach[k] ? '' : ' no') + '"><span><b>' + esc(ACH[k].n) + '</b><br>' + esc(ACH[k].d) + '</span><span>' + (SV.ach[k] ? '✓' : '—') + '</span></div>').join('');
  show('s-mis');
}
function renderWard() {
  const r = rankOf(SV.xp);
  $('coats').innerHTML = BR.COATS.map(c => '<button class="ch' + (c.id === SV.coat ? ' sel' : '') + '" data-c="' + c.id + '"' + (r < c.rank ? ' disabled' : '') + '><canvas></canvas><span>' + esc(r < c.rank ? BR.RANKS[c.rank] : c.name) + '</span></button>').join('');
  $('coats').querySelectorAll('.ch').forEach(b => drawTo(b.querySelector('canvas'), charSprite(SV.char, b.dataset.c)));
  show('s-ward');
}
$('coats').addEventListener('click', e => { const b = e.target.closest('.ch'); if (!b || b.disabled) return; SV.coat = b.dataset.c; save(); SFX.press(); renderWard(); });
function renderGames() {
  $('games').innerHTML = BR.GAMES.map(g => {
    const soon = !g.url, tag = soon ? 'div' : 'a';
    return '<' + tag + ' class="gm' + (soon ? ' soon' : '') + '"' + (soon ? '' : ' href="' + esc(g.url) + '" target="_blank" rel="noopener"') + '><span class="tg">' + esc(g.tag) + '</span><img src="' + esc(g.img) + '" alt="" loading="lazy"><div><b>' + esc(g.n) + '</b><span class="ar">' + esc(g.ar) + '</span><p>' + esc(g.d) + '</p></div></' + tag + '>';
  }).join('');
  show('s-games');
}

/* ---------------- pause ---------------- */
function pause(on) {
  if (!G || cur !== 's-game' || G.ended) return;
  paused = on; $('pause').classList.toggle('hidden', !on);
  if (on) musicOff(); else { musicOn(); last = performance.now(); toast('', 'Hey, you. You’re finally awake.'); }
}
$('b-pause').onclick = () => pause(true);
$('b-resume').onclick = () => pause(false);
$('b-quit').onclick = () => { paused = false; $('pause').classList.add('hidden'); cancelAnimationFrame(raf); musicOff(); G = null; renderMenu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G && cur === 's-game' && G.phase === 'play') pause(true); });

/* ---------------- title ---------------- */
$('tip').textContent = pick(BR.TIPS);
(function titleAnim() {
  const c = $('title-cv'), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const ids = ['orange', 'shrimp', 'bread', 'coffee', 'datepit', 'machboos', 'whey', 'grape'];
  const hero = charSprite(SV.char || 'boy', SV.coat);
  let t = 0;
  (function f() {
    if (cur !== 's-title') return requestAnimationFrame(f);
    t += 1 / 60; x.clearRect(0, 0, 120, 64);
    ids.forEach((id, i) => { const a = t * 0.8 + i / ids.length * Math.PI * 2; const s = ISPR[id]; x.drawImage(s, Math.round(60 + Math.cos(a) * 50 - 6), Math.round(32 + Math.sin(a) * 22 - 6)); });
    x.drawImage(hero, 44, 9 + (Math.floor(t * 2) % 2), 32, 44);
    requestAnimationFrame(f);
  })();
})();
document.fonts && document.fonts.load('600 8px "Pixelify Sans"');
ensureMissions(); save();
if (location.search.includes('debug')) window.__brr = {get G() { return G; }, get N() { return N; }, update, render, sortTo, eject, lowest, offer, sell, spare, closeTalk, SV};
}
