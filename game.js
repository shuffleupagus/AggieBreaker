/* Aggie Breaker — a brick-breaker where No. 16 throws footballs at a maroon pile. */
'use strict';
(() => {
  // ---------- constants ----------
  const W = 420;
  const COLS = 9, CELL_W = 44, ROW_H = 33;
  const GRID_X = (W - COLS * CELL_W) / 2, GRID_Y = 66;
  const ORANGE = '#BF5700', ORANGE_D = '#8f3f00', MAROON = '#500000', CREAM = '#f6f3ec';
  const BASE_PW = 84, BALL_R = 7, MAX_BALLS = 6;
  const SKINS = ['#f1c6a3', '#e0ac85', '#c98b5e', '#a86b45', '#7a4a2c', '#5a3520'];
  const NUMS = [2, 4, 5, 7, 9, 11, 14, 18, 21, 23, 27, 31, 33, 44, 52, 55, 62, 68, 71, 77, 88, 90, 95, 99];
  const TYPES = {
    1: { hp: 1, pts: 50, drop: 0.15 },
    2: { hp: 2, pts: 100, drop: 0.16 },
    3: { hp: 3, pts: 200, drop: 0.32 },
    4: { hp: Infinity, pts: 0, drop: 0 }
  };
  const POWERS = {
    wide:  { label: 'WIDE',  color: '#e06a12', weight: 24, time: 15 },
    multi: { label: '×3',    color: '#1d6fd8', weight: 22 },
    slow:  { label: 'SLOW',  color: '#0e8064', weight: 18, time: 10 },
    catch: { label: 'CATCH', color: '#6d3fd6', weight: 15, time: 15 },
    blaze: { label: 'BLAZE', color: '#d42020', weight: 12, time: 8 },
    life:  { label: '+1',    color: '#b98a00', weight: 7 }
  };
  const LEVELS = [
    { name: 'The Pyramid', map: ['....1....', '...121...', '..11111..', '.1112111.', '111111111', '222222222'] },
    { name: 'Midfield Wall', map: ['111111111', '121212121', '111111111', '1.11311.1', '222222222'] },
    { name: 'Goalposts', map: ['33.....33', '11.....11', '21.....12', '11.111.11', '113111311', '222222222'] },
    { name: 'The Diamond', map: ['....3....', '...121...', '..12321..', '.1231321.', '..12321..', '...121...', '....1....'] },
    { name: 'Dogpile', map: ['#...3...#', '1..121..1', '11.222.11', '111232111', '#1111111#', '222222222'] },
    { name: 'Checkerboard', map: ['1.1.1.1.1', '.2.2.2.2.', '1.3.1.3.1', '.2.2.2.2.', '1.1.1.1.1', '2#2#2#2#2'] },
    { name: 'The Arch', map: ['..33333..', '.2222222.', '12.....21', '11.....11', '11.###.11', '22.....22'] },
    { name: 'Fortress', map: ['3#3#3#3#3', '222222222', '1.1.1.1.1', '111111111', '#.#...#.#', '222222222'] },
    { name: 'Big Pile', map: ['....3....', '...323...', '..32123..', '.3211123.', '321111123', '222222222', '#2#2#2#2#'] },
    { name: 'Senior Day', map: ['333333333', '322222223', '321111123', '321111123', '322222223', '333333333'] }
  ];

  // ---------- helpers ----------
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aggieBreaker.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aggieBreaker.' + k, JSON.stringify(v)); } catch (e) { /* storage off */ } }
  };
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function fs(g, fill, stroke, lw) { g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw || 1.2; g.strokeStyle = stroke; g.stroke(); } }
  const INK = 'rgba(25,8,4,.7)';
  const NUM_FONT = '"Graduate", "Arial Black", Impact, sans-serif';

  // ---------- DOM ----------
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const stage = $('stage');
  const ui = {
    score: $('score'), level: $('level'), best: $('best'), lives: $('lives'), chips: $('chips'),
    banner: $('banner'), title: $('title'), pause: $('pause'), over: $('over'),
    overScore: $('overScore'), overBest: $('overBest'), overLevel: $('overLevel'), newBest: $('newBest'),
    titleBest: $('titleBest'), hud: $('hud')
  };

  // ---------- state ----------
  let H = 760, scale = 1, dpr = 1, pxScale = 1;
  let mode = 'title';          // title | play | clear | over
  let paused = false;
  let score = 0, lives = 3, level = 1, best = store.get('best', 0) | 0;
  let combo = 0, remaining = 0, t = 0, shake = 0;
  let respawnT = 0, clearT = 0, overT = 0, bannerT = 0, idleT = 0;
  const settings = Object.assign({ sound: true, buzz: true }, store.get('settings', {}));
  const player = { x: W / 2, targetX: W / 2, y: H - 84, w: BASE_PW, vx: 0, throwT: 0 };
  const effects = { wide: 0, slow: 0, catch: 0, blaze: 0 };
  let speedFactor = 1;
  let grid = [], balls = [], drops = [], parts = [], bodies = [], texts = [];
  const keys = { left: false, right: false };

  // ---------- audio (synth only) ----------
  let actx = null, master = null, noiseBuf = null;
  function audioInit() {
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = new AC();
        master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination);
        noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { actx = null; }
  }
  const quiet = () => !actx || !settings.sound || mode.startsWith('title');
  function tone(f, d, type, v, f2, delay) {
    if (quiet()) return;
    try {
      const t0 = actx.currentTime + (delay || 0);
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v || 0.15, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.03);
    } catch (e) { /* ignore */ }
  }
  function noise(d, v, freq, delay) {
    if (quiet()) return;
    try {
      const t0 = actx.currentTime + (delay || 0);
      const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
      s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq || 1000;
      g.gain.setValueAtTime(v || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + d + 0.02);
    } catch (e) { /* ignore */ }
  }
  const sfx = {
    wall() { tone(640, 0.035, 'square', 0.05); },
    paddle() { noise(0.07, 0.3, 500); tone(190, 0.1, 'triangle', 0.28, 110); },
    hit(c) { tone(330 + c * 35, 0.07, 'square', 0.1); noise(0.05, 0.12, 1800); },
    knock(c) { noise(0.2, 0.35, 1300); tone(520 + Math.min(c, 12) * 40, 0.14, 'triangle', 0.22, 210); },
    clank() { tone(1180, 0.07, 'square', 0.07, 780); tone(1760, 0.05, 'square', 0.04); },
    throw() { tone(600, 0.14, 'sine', 0.09, 1500); noise(0.1, 0.06, 3000); },
    power() { [660, 880, 1175].forEach((f, i) => tone(f, 0.1, 'triangle', 0.16, null, i * 0.06)); },
    life() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, 'triangle', 0.16, null, i * 0.07)); },
    lose() { tone(420, 0.55, 'sawtooth', 0.13, 70); noise(0.4, 0.12, 400); },
    clear() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i === 6 ? 0.4 : 0.12, 'triangle', 0.18, null, i * 0.1)); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, null, i * 0.2)); }
  };
  function buzz(p) { if (!settings.buzz || mode.startsWith('title')) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no haptics */ } }

  // ---------- sprites ----------
  const sprites = new Map();
  function sprite(key, w, h, draw) {
    let s = sprites.get(key);
    if (!s) {
      s = document.createElement('canvas');
      s.width = Math.max(1, Math.ceil(w * pxScale)); s.height = Math.max(1, Math.ceil(h * pxScale));
      const g = s.getContext('2d'); g.scale(pxScale, pxScale); draw(g);
      sprites.set(key, s);
    }
    return s;
  }
  // A maroon-uniformed player, front view, in a 44x44 box (the brick cell is the lower 33px).
  function drawAggie(g, type, dmg, num, skin) {
    const cx = 22, big = type === 2, capt = type === 3;
    const jersey = capt ? CREAM : big ? '#420000' : MAROON;
    const trim = capt ? MAROON : CREAM;
    const sw = big ? 21 : 18;
    // pants + legs
    rr(g, cx - 11, 32, 22, 11.5, 3); fs(g, CREAM, INK);
    g.fillStyle = MAROON; g.fillRect(cx - 10, 34, 2, 9); g.fillRect(cx + 8, 34, 2, 9);
    g.fillStyle = 'rgba(40,20,20,.55)'; g.fillRect(cx - 0.6, 36, 1.2, 7.5);
    // arms
    rr(g, cx - sw - 1, 17, 7.5, 14, 3.5); fs(g, jersey, INK);
    rr(g, cx + sw - 6.5, 17, 7.5, 14, 3.5); fs(g, jersey, INK);
    circ(g, cx - sw + 2.7, 32, 3.1); fs(g, skin, INK, 1);
    circ(g, cx + sw - 2.7, 32, 3.1); fs(g, skin, INK, 1);
    // torso + pads
    rr(g, cx - sw + 4, 15, (sw - 4) * 2, 20, 5); fs(g, jersey, INK);
    rr(g, cx - sw, 13.5, sw * 2, 8.5, 4.5); fs(g, jersey, INK);
    g.fillStyle = trim; g.fillRect(cx - sw + 0.6, 21.5, 6.5, 1.8); g.fillRect(cx + sw - 7.1, 21.5, 6.5, 1.8);
    if (capt) { g.fillStyle = MAROON; g.fillRect(cx - sw + 4, 14.2, (sw - 4) * 2, 1.4); }
    if (big) {
      g.fillStyle = trim; g.fillRect(cx - sw + 0.6, 25, 6.5, 1.6); g.fillRect(cx + sw - 7.1, 25, 6.5, 1.6);
      g.beginPath(); g.moveTo(cx - 5, 15); g.lineTo(cx, 19); g.lineTo(cx + 5, 15); g.lineWidth = 1.6; g.strokeStyle = trim; g.stroke();
    }
    // number
    g.font = '700 10px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 2; g.strokeStyle = capt ? 'rgba(255,255,255,.9)' : 'rgba(30,0,0,.6)';
    g.strokeText(String(num), cx, 28); g.fillStyle = trim; g.fillText(String(num), cx, 28);
    // helmet
    const hr = big ? 9.6 : 8.7;
    circ(g, cx, 9.3, hr); fs(g, capt ? '#5c0a0a' : MAROON, INK);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(cx - 1.1, 0.8, 2.2, 5.2);
    circ(g, cx - 3.5, 5.3, 2.2); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
    // face
    rr(g, cx - 5.2, 7.2, 10.4, 7.4, 3); fs(g, skin, INK, 0.9);
    // eyes by damage
    g.fillStyle = '#1a0d08'; g.strokeStyle = '#1a0d08'; g.lineWidth = 1.1;
    if (dmg === 0) {
      circ(g, cx - 2.3, 10.2, 0.95); g.fill(); circ(g, cx + 2.3, 10.2, 0.95); g.fill();
      g.beginPath(); g.moveTo(cx - 4, 8.2); g.lineTo(cx - 1, 9.1); g.moveTo(cx + 4, 8.2); g.lineTo(cx + 1, 9.1); g.stroke();
    } else {
      g.beginPath(); g.moveTo(cx - 3.3, 9.2); g.lineTo(cx - 1.3, 11.2); g.moveTo(cx - 1.3, 9.2); g.lineTo(cx - 3.3, 11.2); g.stroke();
      if (dmg >= 2) { g.beginPath(); g.moveTo(cx + 1.3, 9.2); g.lineTo(cx + 3.3, 11.2); g.moveTo(cx + 3.3, 9.2); g.lineTo(cx + 1.3, 11.2); g.stroke(); }
      else { circ(g, cx + 2.3, 10.2, 0.95); g.fill(); }
      g.beginPath(); g.arc(cx, 13.4, 1.5, Math.PI, 0); g.stroke();
    }
    // facemask
    g.strokeStyle = '#d9d9d9'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(cx - 5.6, 11.6); g.lineTo(cx + 5.6, 11.6); g.moveTo(cx - 5.2, 14.2); g.lineTo(cx + 5.2, 14.2);
    g.moveTo(cx, 11.6); g.lineTo(cx, 14.6); g.stroke();
    // damage: grass stains, cracked helmet
    if (dmg >= 1) {
      g.fillStyle = 'rgba(70,110,40,.75)';
      circ(g, cx - 7, 25, 2.6); g.fill(); circ(g, cx + 5, 33, 2.2); g.fill(); circ(g, cx + 9, 19, 1.8); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(cx + 4, 2.5); g.lineTo(cx + 5.5, 5.5); g.lineTo(cx + 4.2, 7); g.stroke();
    }
    if (dmg >= 2) {
      g.fillStyle = 'rgba(70,110,40,.75)'; circ(g, cx + 2, 20, 2.4); g.fill(); circ(g, cx - 9, 37, 2.4); g.fill();
      g.fillStyle = '#ffd84a';
      for (let i = 0; i < 3; i++) { const a = i * 2.1; circ(g, cx + Math.cos(a) * 11, 3 + Math.sin(a) * 2.5, 1.3); g.fill(); }
    }
  }
  // An indestructible padded tackling sled.
  function drawSled(g) {
    rr(g, 2, 15, 40, 26, 4); fs(g, '#5d6670', INK);
    g.fillStyle = '#3d444c'; g.fillRect(4, 36, 36, 4);
    for (let i = 0; i < 2; i++) { rr(g, 6 + i * 17, 4, 15, 30, 6); fs(g, i ? '#8a949f' : '#7b8590', INK); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(9, 8, 2.5, 22); g.fillRect(26, 8, 2.5, 22);
    g.fillStyle = ORANGE; g.fillRect(6, 17, 15, 3); g.fillRect(23, 17, 15, 3);
  }
  function brickSprite(b) {
    if (b.type === 4) return sprite('sled', 44, 44, drawSled);
    const dmg = b.maxHp - b.hp;
    return sprite('a' + b.type + '_' + dmg + '_' + b.num + '_' + b.skin, 44, 44, g => drawAggie(g, b.type, dmg, b.num, SKINS[b.skin]));
  }
  function dropSprite(type) {
    const p = POWERS[type];
    return sprite('p_' + type, 52, 22, g => {
      rr(g, 1, 1, 50, 20, 10); fs(g, p.color, 'rgba(255,255,255,.9)', 1.6);
      rr(g, 4, 3, 44, 7, 4); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
      g.font = '700 11px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff'; g.fillText(p.label, 26, 11.5);
    });
  }
  let field = null;
  function buildField() {
    field = document.createElement('canvas');
    field.width = Math.ceil(W * pxScale); field.height = Math.ceil(H * pxScale);
    const g = field.getContext('2d'); g.scale(pxScale, pxScale);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#174f2a'); bg.addColorStop(1, '#1f6a36');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0, i = 0; y < H; y += 44, i++) { if (i % 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, y, W, 44); } }
    // top end zone: maroon hatch
    g.fillStyle = 'rgba(80,0,0,.55)'; g.fillRect(0, 0, W, 26);
    g.save(); g.beginPath(); g.rect(0, 0, W, 26); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 6;
    for (let x = -30; x < W + 30; x += 18) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 26); g.stroke(); }
    g.restore();
    // yard lines + hashes
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 2;
    for (let y = 26; y < H - 30; y += 88) { g.beginPath(); g.moveTo(10, y); g.lineTo(W - 10, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.22)';
    for (let y = 26; y < H - 30; y += 17.6) { g.fillRect(14, y, 8, 1.5); g.fillRect(W - 22, y, 8, 1.5); g.fillRect(W * 0.38, y, 6, 1.5); g.fillRect(W * 0.62 - 6, y, 6, 1.5); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(3, 0, 3, H); g.fillRect(W - 6, 0, 3, H);
    // bottom end zone: burnt orange checkerboard
    const ez = H - 30;
    for (let x = 0, i = 0; x < W; x += 15, i++) {
      for (let y = ez, j = 0; y < H; y += 15, j++) {
        g.fillStyle = (i + j) % 2 ? 'rgba(191,87,0,.85)' : 'rgba(255,255,255,.82)'; g.fillRect(x, y, 15, 15);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, ez - 2, W, 2);
    // stadium light glow + vignette
    [[30, -20], [W - 30, -20]].forEach(([x, y]) => {
      const lg = g.createRadialGradient(x, y, 4, x, y, 220); lg.addColorStop(0, 'rgba(255,250,220,.30)'); lg.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
    });
    const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  // ---------- player (No. 16, seen from behind) ----------
  function handPos(p) {
    const sx = player.x + player.w / 2 - 8, sy = player.y + 3;
    const cocked = [sx + 3, sy - 31], up = [sx - 9, sy - 42], down = [sx + 7, sy + 19];
    if (p.holding) return cocked;
    if (player.throwT > 0) { const k = player.throwT / 0.3; return k > 0.5 ? lerp2(up, cocked, (k - 0.5) * 2) : lerp2(down, up, k * 2); }
    return down;
  }
  const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  function drawPlayer(g) {
    const x = player.x, y = player.y, pw = player.w;
    const holding = balls.some(b => b.held && !b.caught);
    const tw = Math.min(56, 40 + pw * 0.14);
    // shadow
    g.beginPath(); g.ellipse(x, y + 47, pw * 0.42, 6, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
    // legs (white pants, orange stripe), cleats
    const stride = Math.sin(t * 14) * Math.min(1, Math.abs(player.vx) / 300) * 3;
    [-1, 1].forEach(s => {
      rr(g, x + s * 8 - 6.5, y + 26 + (s > 0 ? stride : -stride) * 0.3, 13, 17, 4); fs(g, '#f7f7f4', INK);
      g.fillStyle = ORANGE; g.fillRect(x + s * 8 + (s > 0 ? 4 : -6.5), y + 27, 2.5, 13);
      rr(g, x + s * 8 - 6, y + 41, 12, 6, 3); fs(g, '#1b1b1b', null);
    });
    // left arm (down)
    g.lineCap = 'round';
    const lx = x - pw / 2 + 8, ly = y + 3;
    g.strokeStyle = INK; g.lineWidth = 10; line(g, lx, ly, lx - 4, ly + 20);
    g.strokeStyle = ORANGE; g.lineWidth = 8; line(g, lx, ly, lx - 3, ly + 12);
    g.strokeStyle = '#c98b5e'; g.lineWidth = 6.5; line(g, lx - 3, ly + 12, lx - 4, ly + 20);
    // torso
    rr(g, x - tw / 2, y + 1, tw, 30, 7); fs(g, ORANGE, INK, 1.4);
    // shoulder pads
    rr(g, x - pw / 2, y - 5, pw, 15, 7.5); fs(g, ORANGE, INK, 1.4);
    g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x - pw / 2 + 4, y - 3.5, pw - 8, 4, 2); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - pw / 2 + 3, y + 4, 9, 2.4); g.fillRect(x + pw / 2 - 12, y + 4, 9, 2.4);
    // number 16 on the back
    g.font = '700 17px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = ORANGE_D; g.strokeText('16', x, y + 19); g.fillStyle = '#fff'; g.fillText('16', x, y + 19);
    // neck + helmet (back view)
    rr(g, x - 5, y - 9, 10, 8, 3); fs(g, '#c98b5e', INK, 1);
    circ(g, x, y - 13, 12.5); fs(g, ORANGE, INK, 1.5);
    g.fillStyle = '#fff'; g.fillRect(x - 1.6, y - 25.3, 3.2, 21);
    circ(g, x - 4.5, y - 18, 3.5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill();
    g.fillStyle = '#d0d0d0'; g.fillRect(x - 7, y - 3.5, 14, 2.2); // facemask peeking
    // throwing arm
    const [hx, hy] = handPos({ holding });
    const sx = x + pw / 2 - 8, sy = y + 3;
    const ex = (sx + hx) / 2 + 7, ey = (sy + hy) / 2 + 2;
    g.strokeStyle = INK; g.lineWidth = 10; line(g, sx, sy, ex, ey); g.lineWidth = 8.5; line(g, ex, ey, hx, hy);
    g.strokeStyle = ORANGE; g.lineWidth = 8; line(g, sx, sy, ex, ey);
    g.strokeStyle = '#c98b5e'; g.lineWidth = 6.5; line(g, ex, ey, hx, hy);
    g.strokeStyle = '#fff'; g.lineWidth = 6.8; line(g, ex + (hx - ex) * 0.55, ey + (hy - ey) * 0.55, ex + (hx - ex) * 0.7, ey + (hy - ey) * 0.7);
    circ(g, hx, hy, 3.6); fs(g, '#c98b5e', INK, 1);
  }
  function line(g, a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }

  function drawFootball(g, x, y, ang, spin, blaze, s) {
    s = s || 1;
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    if (blaze) {
      g.beginPath(); g.ellipse(-4, 0, 15, 8, 0, 0, Math.PI * 2);
      const fg = g.createRadialGradient(0, 0, 2, -4, 0, 15); fg.addColorStop(0, 'rgba(255,220,80,.9)'); fg.addColorStop(1, 'rgba(255,80,0,0)');
      g.fillStyle = fg; g.fill();
    }
    g.beginPath(); g.ellipse(0, 0, 10, 6.2, 0, 0, Math.PI * 2);
    const bg = g.createLinearGradient(0, -6, 0, 6); bg.addColorStop(0, '#a5602f'); bg.addColorStop(1, '#6b3515');
    fs(g, bg, '#2c1406', 1.3);
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-6.4, -4.4); g.quadraticCurveTo(-5.2, 0, -6.4, 4.4); g.moveTo(6.4, -4.4); g.quadraticCurveTo(5.2, 0, 6.4, 4.4); g.stroke();
    const c = Math.cos(spin), ly = Math.sin(spin) * 3.2;
    if (c > -0.35) {
      g.globalAlpha = clamp((c + 0.35) * 1.6, 0, 1);
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3.4, ly); g.lineTo(3.4, ly);
      for (let i = -2; i <= 2; i++) { g.moveTo(i * 1.5, ly - 1.4); g.lineTo(i * 1.5, ly + 1.4); }
      g.stroke(); g.globalAlpha = 1;
    }
    g.restore();
  }

  // ---------- level setup ----------
  function levelInfo(n) {
    const i = (n - 1) % LEVELS.length, loop = Math.floor((n - 1) / LEVELS.length);
    return { def: LEVELS[i], loop, name: (loop ? 'Overtime ' + loop + ': ' : '') + LEVELS[i].name };
  }
  function baseSpeed() {
    const { loop } = levelInfo(level);
    return Math.min(345 + (level - 1) * 12, 455) + loop * 35;
  }
  function buildLevel(n) {
    const { def, loop } = levelInfo(n);
    grid = []; remaining = 0;
    def.map.forEach((row, r) => {
      const line = [];
      for (let c = 0; c < COLS; c++) {
        const ch = row[c];
        if (ch === '.' || ch === undefined) { line.push(null); continue; }
        let type = ch === '#' ? 4 : +ch;
        if (loop && type < 3 && Math.random() < 0.25 * loop) type++;
        const tp = TYPES[type];
        const b = { r, c, type, hp: tp.hp, maxHp: tp.hp, num: pick(NUMS), skin: (Math.random() * SKINS.length) | 0,
          x: GRID_X + c * CELL_W, y: GRID_Y + r * ROW_H, w: CELL_W, h: ROW_H, alive: true, wob: 0, wobDir: 1 };
        if (type !== 4) remaining++;
        line.push(b);
      }
      grid.push(line);
    });
  }
  function newBall(held) {
    return { x: player.x, y: player.y - 30, dx: 0, dy: -1, spd: baseSpeed(), held: !!held, caught: false, off: 0,
      heldT: 0, spin: 0, trail: [], idle: 0 };
  }
  function resetBalls() {
    balls = [newBall(true)];
    for (const k in effects) effects[k] = 0;
    drops = [];
  }

  // ---------- flow ----------
  function startGame() {
    audioInit();
    score = 0; lives = 3; level = 1; combo = 0;
    mode = 'play'; paused = false;
    buildLevel(level); resetBalls(); bodies = []; parts = []; texts = [];
    player.x = player.targetX = W / 2; player.w = BASE_PW;
    showOverlay(null); showBanner();
    hudDirty = true;
  }
  function startAttract() {
    mode = 'title'; paused = false;
    level = 1; buildLevel(1); resetBalls(); bodies = []; parts = []; texts = [];
    player.x = player.targetX = W / 2; player.w = BASE_PW;
    ui.titleBest.textContent = best ? 'Best ' + best.toLocaleString() : '';
    showOverlay('title');
  }
  function showOverlay(name) {
    ['title', 'pause', 'over'].forEach(n => ui[n].classList.toggle('show', n === name));
    ui.hud.classList.toggle('dim', name === 'title');
  }
  function showBanner(extra) {
    const info = levelInfo(level);
    ui.banner.innerHTML = '';
    const a = document.createElement('small'); a.textContent = 'Level ' + level;
    const b = document.createElement('strong'); b.textContent = info.def.name;
    ui.banner.append(a, b);
    if (info.loop) { const c = document.createElement('small'); c.textContent = 'Overtime ' + info.loop + ': faster footballs'; ui.banner.append(c); }
    if (extra) { const c = document.createElement('em'); c.textContent = extra; ui.banner.prepend(c); }
    ui.banner.classList.add('show'); bannerT = 2.2;
  }
  function setPaused(p) {
    if (mode !== 'play' && mode !== 'clear') return;
    paused = p; showOverlay(p ? 'pause' : null);
    keys.left = keys.right = false;
  }
  function throwBalls() {
    let any = false;
    balls.forEach(b => {
      if (!b.held) return;
      any = true; b.held = false;
      let ang;
      if (b.caught) ang = clamp(b.off / (player.w / 2), -1, 1) * 0.9;
      else { ang = rand(-0.28, 0.18); b.x = clamp(b.x, BALL_R, W - BALL_R); }
      b.caught = false; b.dx = Math.sin(ang); b.dy = -Math.cos(ang); b.heldT = 0;
    });
    if (any) { player.throwT = 0.3; sfx.throw(); buzz(8); idleT = 0; }
  }
  function loseLife() {
    lives--; combo = 0; hudDirty = true;
    sfx.lose(); buzz([70, 50, 70]); shake = 10;
    for (const k in effects) effects[k] = 0;
    drops = [];
    if (lives <= 0) { gameOver(); return; }
    respawnT = 0.7;
  }
  function gameOver() {
    mode = 'over'; overT = 1.0; sfx.over();
    const isBest = score > best;
    if (isBest) { best = score; store.set('best', best); }
    ui.overScore.textContent = score.toLocaleString();
    ui.overBest.textContent = best.toLocaleString();
    ui.overLevel.textContent = 'Reached level ' + level + ' — ' + levelInfo(level).def.name;
    ui.newBest.hidden = !isBest || score === 0;
    hudDirty = true;
  }
  function levelClear() {
    if (mode === 'title') { setTimeout(() => { if (mode === 'title') startAttract(); }, 900); mode = 'title-wait'; return; }
    mode = 'clear'; clearT = 2.0;
    const bonus = 500 + level * 250 + lives * 100;
    score += bonus; hudDirty = true;
    sfx.clear(); buzz([30, 40, 30, 40, 80]);
    texts.push({ x: W / 2, y: H * 0.45, text: 'CLEARED +' + bonus, life: 1.8, max: 1.8, size: 26, color: '#fff' });
    balls.forEach(b => burst(b.x, b.y, 10, ['#fff', ORANGE]));
    balls = []; drops = [];
    for (let i = 0; i < 70; i++) parts.push(confetto(rand(20, W - 20), rand(-20, 40), [ORANGE, '#fff', MAROON]));
  }
  function nextLevel() {
    level++; mode = 'play'; combo = 0;
    buildLevel(level); resetBalls(); showBanner(); hudDirty = true;
  }

  // ---------- effects ----------
  function confetto(x, y, colors) {
    return { x, y, vx: rand(-140, 140), vy: rand(-260, -60), life: rand(0.8, 1.6), max: 1.6, color: pick(colors),
      size: rand(2.5, 5), rot: rand(0, 6), vr: rand(-12, 12), kind: 'c' };
  }
  function burst(x, y, n, colors) { for (let i = 0; i < n; i++) { if (parts.length < 420) parts.push(confetto(x, y, colors)); } }
  function puff(x, y) {
    for (let i = 0; i < 5; i++) parts.push({ x: x + rand(-6, 6), y: y + rand(-4, 4), vx: rand(-40, 40), vy: rand(-60, -10),
      life: 0.5, max: 0.5, color: 'rgba(120,170,80,', size: rand(3, 6), kind: 'd' });
  }
  function spawnDrop(b) {
    if (mode !== 'play' || drops.length >= 3) return;
    let chance = TYPES[b.type].drop;
    if (Math.random() > chance) return;
    let total = 0; for (const k in POWERS) total += (k === 'life' && lives >= 5) ? 0 : POWERS[k].weight;
    let r = Math.random() * total, type = 'wide';
    for (const k in POWERS) { const w = (k === 'life' && lives >= 5) ? 0 : POWERS[k].weight; if ((r -= w) < 0) { type = k; break; } }
    drops.push({ x: b.x + CELL_W / 2, y: b.y + ROW_H / 2, type, vy: 115, t: 0 });
  }
  function applyPower(type) {
    const p = POWERS[type];
    sfx.power(); buzz(25);
    texts.push({ x: player.x, y: player.y - 50, text: type === 'life' ? 'EXTRA LIFE' : p.label, life: 1, max: 1, size: 18, color: '#fff' });
    if (p.time) effects[type] = p.time;
    if (type === 'multi') {
      const live = balls.filter(b => !b.held);
      const src = live.length ? live : balls;
      const add = [];
      src.forEach(b => {
        [-0.45, 0.45].forEach(da => {
          if (balls.length + add.length >= MAX_BALLS) return;
          const nb = newBall(false);
          const a = Math.atan2(b.dx, -b.dy) + da;
          Object.assign(nb, { x: b.held ? player.x : b.x, y: b.held ? player.y - 30 : b.y, dx: Math.sin(a), dy: -Math.abs(Math.cos(a)) * (b.dy > 0 && !b.held ? -1 : 1), spd: b.spd });
          fixAngle(nb); add.push(nb);
        });
      });
      balls.push(...add);
    }
    if (type === 'life') { lives = Math.min(6, lives + 1); sfx.life(); hudDirty = true; }
    if (type === 'catch') { /* handled on contact */ }
  }

  // ---------- physics ----------
  function fixAngle(b) {
    const minY = 0.3;
    if (Math.abs(b.dy) < minY) { b.dy = (b.dy < 0 ? -1 : 1) * minY; }
    const n = Math.hypot(b.dx, b.dy) || 1; b.dx /= n; b.dy /= n;
  }
  function hitPlayer(b) {
    const half = player.w / 2;
    if (b.dy <= 0) return false;
    const top = player.y - 12;
    if (b.y + BALL_R < top || b.y - BALL_R > player.y + 10) return false;
    if (b.x < player.x - half - BALL_R || b.x > player.x + half + BALL_R) return false;
    combo = 0; b.idle = 0;
    if (effects.catch > 0 && mode === 'play') {
      b.held = true; b.caught = true; b.off = clamp(b.x - player.x, -half + 6, half - 6); b.heldT = 0;
      sfx.paddle(); buzz(10);
      return true;
    }
    const off = clamp((b.x - player.x) / half, -1, 1);
    const ang = clamp(off * 1.05 + player.vx * 0.00025, -1.15, 1.15);
    b.dx = Math.sin(ang); b.dy = -Math.cos(ang);
    b.y = top - BALL_R;
    b.spd = Math.min(baseSpeed() + 130, b.spd + 2.5);
    player.throwT = 0.22;
    sfx.paddle(); buzz(10);
    return true;
  }
  function collideBricks(b) {
    const r = BALL_R;
    const c0 = Math.floor((b.x - r - GRID_X) / CELL_W), c1 = Math.floor((b.x + r - GRID_X) / CELL_W);
    const r0 = Math.floor((b.y - r - GRID_Y) / ROW_H), r1 = Math.floor((b.y + r - GRID_Y) / ROW_H);
    let best = null, bestD = Infinity, bestCx = 0, bestCy = 0;
    for (let rr_ = Math.max(0, r0); rr_ <= r1 && rr_ < grid.length; rr_++) {
      for (let cc = Math.max(0, c0); cc <= c1 && cc < COLS; cc++) {
        const k = grid[rr_][cc];
        if (!k || !k.alive) continue;
        const cx = clamp(b.x, k.x, k.x + k.w), cy = clamp(b.y, k.y, k.y + k.h);
        const d2 = (b.x - cx) ** 2 + (b.y - cy) ** 2;
        if (d2 > r * r) continue;
        if (effects.blaze > 0 && k.type !== 4) { damage(k, 3, b); continue; }
        if (d2 < bestD) { best = k; bestD = d2; bestCx = cx; bestCy = cy; }
      }
    }
    if (!best) return false;
    let nx = b.x - bestCx, ny = b.y - bestCy;
    if (nx === 0 && ny === 0) {
      // centre inside the block: push out the shortest way
      const left = b.x - best.x, right = best.x + best.w - b.x, top = b.y - best.y, bot = best.y + best.h - b.y;
      const m = Math.min(left, right, top, bot);
      if (m === left) nx = -1; else if (m === right) nx = 1; else if (m === top) ny = -1; else ny = 1;
    }
    const d = Math.hypot(nx, ny); nx /= d; ny /= d;
    const vn = b.dx * nx + b.dy * ny;
    if (vn < 0) { b.dx -= 2 * vn * nx; b.dy -= 2 * vn * ny; }
    const push = r - Math.sqrt(bestD) + 0.05;
    if (push > 0) { b.x += nx * push; b.y += ny * push; }
    fixAngle(b);
    damage(best, 1, b);
    return true;
  }
  function damage(k, amt, ball) {
    k.wob = 1; k.wobDir = ball && ball.dx < 0 ? -1 : 1;
    if (k.type === 4) { sfx.clank(); burst(ball.x, ball.y, 3, ['#cfd5db', '#fff']); return; }
    ball.idle = 0;
    k.hp -= amt; combo++;
    if (k.hp > 0) { score += 10; sfx.hit(combo); puff(k.x + 22, k.y + 10); hudDirty = true; buzz(6); return; }
    k.alive = false; remaining--;
    const pts = TYPES[k.type].pts + Math.min(200, Math.max(0, combo - 1) * 10);
    score += pts; hudDirty = true;
    const spr = brickSprite(Object.assign({}, k, { hp: Math.max(0, k.maxHp - 1) }));
    bodies.push({ img: spr, x: k.x + 22, y: k.y + 11, vx: (ball ? ball.dx : 0) * 90 + rand(-70, 70), vy: rand(-230, -150), rot: 0, vr: rand(-9, 9), life: 2.2 });
    burst(k.x + 22, k.y + 16, k.type === 3 ? 22 : 14, [MAROON, '#fff', MAROON, ORANGE]);
    if (texts.length < 8) texts.push({ x: k.x + 22, y: k.y + 8, text: '+' + pts, life: 0.8, max: 0.8, size: 13, color: '#fff' });
    if (combo >= 5 && combo % 5 === 0) texts.push({ x: k.x + 22, y: k.y + 26, text: combo + 'x COMBO', life: 0.9, max: 0.9, size: 15, color: '#ffcf8a' });
    sfx.knock(combo); buzz(k.type === 1 ? 12 : 22);
    if (k.type >= 2) shake = Math.max(shake, 3 + k.type);
    spawnDrop(k);
    if (remaining <= 0) levelClear();
  }
  function moveBall(b, dt) {
    const dist = b.spd * speedFactor * dt;
    const n = Math.max(1, Math.ceil(dist / 3)), step = dist / n;
    for (let i = 0; i < n; i++) {
      b.x += b.dx * step; b.y += b.dy * step;
      if (b.x < BALL_R) { b.x = BALL_R; b.dx = Math.abs(b.dx); sfx.wall(); fixAngle(b); }
      else if (b.x > W - BALL_R) { b.x = W - BALL_R; b.dx = -Math.abs(b.dx); sfx.wall(); fixAngle(b); }
      if (b.y < BALL_R) { b.y = BALL_R; b.dy = Math.abs(b.dy); sfx.wall(); }
      if (hitPlayer(b)) { if (b.held) return; continue; }
      if (b.y < GRID_Y + grid.length * ROW_H + BALL_R) { if (collideBricks(b) && (mode !== 'play' && mode !== 'title')) return; }
      if (mode === 'clear' || mode === 'title-wait') return;
    }
  }

  // ---------- update ----------
  let hudDirty = true, chipT = 0;
  function update(dt) {
    t += dt;
    if (mode === 'title') attractAI(dt);
    // player
    if (keys.left) player.targetX -= 560 * dt;
    if (keys.right) player.targetX += 560 * dt;
    const targetW = effects.wide > 0 ? BASE_PW * 1.5 : BASE_PW;
    player.w += (targetW - player.w) * Math.min(1, dt * 8);
    const half = player.w / 2;
    player.targetX = clamp(player.targetX, half, W - half);
    const px = player.x;
    player.x += (player.targetX - player.x) * Math.min(1, dt * 28);
    player.x = clamp(player.x, half, W - half);
    player.vx = player.vx * 0.7 + ((player.x - px) / dt) * 0.3;
    player.throwT = Math.max(0, player.throwT - dt);
    // effect timers
    for (const k in effects) if (effects[k] > 0) effects[k] = Math.max(0, effects[k] - dt);
    speedFactor += ((effects.slow > 0 ? 0.62 : 1) - speedFactor) * Math.min(1, dt * 4);
    if (effects.catch <= 0) balls.forEach(b => { if (b.caught) { b.heldT = 99; } });

    // balls
    let anyHeld = false;
    for (const b of balls) {
      b.spin += dt * (b.held ? 2 : 22);
      if (b.held) {
        anyHeld = true; b.heldT += dt;
        if (b.caught) { b.x = player.x + b.off; b.y = player.y - 12 - BALL_R; }
        else { const [hx, hy] = handPos({ holding: true }); b.x = hx; b.y = hy - 6; }
        b.trail.length = 0;
        if ((b.caught && b.heldT > 2.2) || (mode === 'title' && b.heldT > 0.9)) throwBalls();
        continue;
      }
      b.trail.push(b.x, b.y); if (b.trail.length > 16) b.trail.splice(0, 2);
      moveBall(b, dt);
      b.idle += dt;
      if (b.idle > 9) { const a = Math.atan2(b.dx, -b.dy) + rand(-0.35, 0.35); b.dx = Math.sin(a); b.dy = -Math.cos(a); fixAngle(b); b.idle = 0; }
      if (effects.blaze > 0 && Math.random() < 0.6) parts.push({ x: b.x, y: b.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.35, max: 0.35, color: pick(['#ffb02e', '#ff5a1f', '#ffd84a']), size: rand(2, 4), kind: 'f' });
    }
    if (mode === 'play' || mode === 'title') {
      const before = balls.length;
      balls = balls.filter(b => b.y < H + 30);
      if (before && !balls.length && respawnT <= 0) {
        if (mode === 'title') { balls = [newBall(true)]; }
        else loseLife();
      }
    }
    if (respawnT > 0) { respawnT -= dt; if (respawnT <= 0 && mode === 'play') { balls = [newBall(true)]; player.w = BASE_PW; } }
    if (mode === 'play' && anyHeld && !balls.some(b => b.caught)) idleT += dt; else idleT = 0;

    // drops
    for (const d of drops) {
      d.y += d.vy * dt; d.t += dt;
      if (d.y + 10 > player.y - 10 && d.y - 10 < player.y + 12 && Math.abs(d.x - player.x) < player.w / 2 + 24) { d.got = true; applyPower(d.type); }
    }
    drops = drops.filter(d => !d.got && d.y < H + 20);

    // particles, bodies, texts
    for (const p of parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'c') { p.vy += 520 * dt; p.vx *= 0.99; p.rot += p.vr * dt; }
      else if (p.kind === 'd') { p.vy += 60 * dt; }
    }
    parts = parts.filter(p => p.life > 0 && p.y < H + 20);
    for (const o of bodies) { o.life -= dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; }
    bodies = bodies.filter(o => o.life > 0 && o.y < H + 60);
    for (const x of texts) { x.life -= dt; x.y -= 30 * dt; }
    texts = texts.filter(x => x.life > 0);
    for (const row of grid) for (const k of row) if (k && k.wob > 0) k.wob = Math.max(0, k.wob - dt * 3.5);
    shake = Math.max(0, shake - dt * 30);

    // flow timers
    if (mode === 'clear') { clearT -= dt; if (clearT <= 0) nextLevel(); }
    if (mode === 'over' && overT > 0) { overT -= dt; if (overT <= 0) showOverlay('over'); }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) ui.banner.classList.remove('show'); }
    chipT -= dt; if (chipT <= 0) { chipT = 0.2; renderChips(); }
    if (hudDirty) renderHud();
  }
  function attractAI(dt) {
    const live = balls.filter(b => !b.held && b.dy > 0);
    let tx = W / 2;
    if (live.length) { const b = live.reduce((a, c) => (c.y > a.y ? c : a)); tx = b.x + Math.sin(t * 0.7) * player.w * 0.3; }
    else if (balls.length) tx = balls[0].x;
    player.targetX += (tx - player.targetX) * Math.min(1, dt * 7);
  }

  // ---------- render ----------
  function render() {
    ctx.setTransform(pxScale, 0, 0, pxScale, 0, 0);
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.4, rand(-shake, shake) * 0.4);
    if (field) ctx.drawImage(field, 0, 0, W, H);
    // bricks: top rows first so lower rows stack in front
    for (const row of grid) {
      for (const k of row) {
        if (!k || !k.alive) continue;
        const s = brickSprite(k);
        if (k.wob > 0) {
          ctx.save(); ctx.translate(k.x + 22, k.y + 33);
          ctx.rotate(Math.sin(k.wob * 18) * 0.12 * k.wob * k.wobDir);
          ctx.drawImage(s, -22, -44, 44, 44); ctx.restore();
        } else ctx.drawImage(s, k.x, k.y - 11, 44, 44);
      }
    }
    for (const o of bodies) {
      ctx.save(); ctx.globalAlpha = clamp(o.life / 0.6, 0, 1);
      ctx.translate(o.x, o.y + 11); ctx.rotate(o.rot); ctx.drawImage(o.img, -22, -22, 44, 44); ctx.restore();
    }
    for (const d of drops) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.sin(d.t * 5) * 0.12);
      ctx.drawImage(dropSprite(d.type), -26, -11, 52, 22); ctx.restore();
    }
    drawPlayer(ctx);
    for (const b of balls) {
      const tr = b.trail;
      for (let i = 0; i < tr.length; i += 2) {
        const a = (i / tr.length) * 0.35;
        ctx.globalAlpha = a; circ(ctx, tr[i], tr[i + 1], BALL_R * (0.4 + i / tr.length * 0.5));
        ctx.fillStyle = effects.blaze > 0 ? '#ff7a1f' : '#fff'; ctx.fill();
      }
      ctx.globalAlpha = 1;
      const ang = b.held ? -1.2 : Math.atan2(b.dy, b.dx);
      drawFootball(ctx, b.x, b.y, ang, b.spin, effects.blaze > 0 && !b.held);
    }
    for (const p of parts) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.kind === 'c') {
        ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
      } else if (p.kind === 'd') {
        circ(ctx, p.x, p.y, p.size * (1.4 - a * 0.4)); ctx.fillStyle = p.color + (a * 0.5) + ')'; ctx.fill();
      } else {
        ctx.globalAlpha = a; circ(ctx, p.x, p.y, p.size * a + 0.5); ctx.fillStyle = p.color; ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const x of texts) {
      ctx.globalAlpha = clamp(x.life / x.max * 1.5, 0, 1);
      ctx.font = '700 ' + x.size + 'px ' + NUM_FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,10,0,.75)'; const tx = clamp(x.x, 64, W - 64); ctx.strokeText(x.text, tx, x.y);
      ctx.fillStyle = x.color; ctx.fillText(x.text, tx, x.y);
    }
    ctx.globalAlpha = 1;
    if (mode === 'play' && !paused && balls.some(b => b.held && !b.caught) && respawnT <= 0) {
      const a = 0.55 + Math.sin(t * 5) * 0.35;
      ctx.globalAlpha = a; ctx.font = '700 15px ' + NUM_FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)';
      const msg = idleT > 6 ? 'TAP ANYWHERE TO THROW' : 'TAP TO THROW';
      ctx.strokeText(msg, W / 2, player.y - 78); ctx.fillStyle = '#fff'; ctx.fillText(msg, W / 2, player.y - 78);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- HUD ----------
  const shownHud = {};
  function renderHud() {
    hudDirty = false;
    const sc = mode === 'title' ? 0 : score;
    if (shownHud.s !== sc) { ui.score.textContent = sc.toLocaleString(); shownHud.s = sc; }
    if (shownHud.l !== level) { ui.level.textContent = level; shownHud.l = level; }
    const bs = Math.max(best, mode === 'title' ? 0 : score);
    if (shownHud.b !== bs) { ui.best.textContent = bs.toLocaleString(); shownHud.b = bs; }
    const lv = mode === 'title' ? 3 : Math.max(0, lives);
    if (shownHud.v !== lv) {
      ui.lives.innerHTML = '';
      for (let i = 0; i < lv; i++) { const s = document.createElement('i'); ui.lives.append(s); }
      ui.lives.setAttribute('aria-label', lv + ' lives left');
      shownHud.v = lv;
    }
  }
  function renderChips() {
    const parts_ = [];
    for (const k in effects) if (effects[k] > 0 && mode === 'play') parts_.push([k, effects[k]]);
    const key = parts_.map(p => p[0] + Math.ceil(p[1])).join(',');
    if (ui.chips.dataset.k === key) return;
    ui.chips.dataset.k = key; ui.chips.innerHTML = '';
    parts_.forEach(([k, v]) => {
      const c = document.createElement('span'); c.className = 'chip'; c.style.background = POWERS[k].color;
      c.textContent = POWERS[k].label + ' ' + Math.ceil(v);
      ui.chips.append(c);
    });
  }

  // ---------- sizing ----------
  function resize() {
    const r = stage.getBoundingClientRect();
    const sw = Math.max(200, r.width), sh = Math.max(300, r.height);
    H = Math.round(clamp(W * sh / sw, 620, 940));
    scale = Math.min(sw / W, sh / H);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    pxScale = canvas.width / W;
    sprites.clear(); buildField();
    const oldY = player.y; player.y = H - 84;
    balls.forEach(b => { if (!b.held) b.y = Math.min(b.y + (player.y - oldY) * (b.y > oldY - 100 ? 1 : 0), H); });
    document.documentElement.style.setProperty('--gw', W * scale + 'px');
  }

  // ---------- input ----------
  const ptrs = new Map();
  let driver = null;
  function toLogicalX(cx) { const r = canvas.getBoundingClientRect(); return (cx - r.left) / scale; }
  stage.addEventListener('pointerdown', e => {
    audioInit();
    if (mode !== 'play' || paused) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, type: e.pointerType });
    if (e.pointerType === 'mouse') { player.targetX = toLogicalX(e.clientX); throwBalls(); return; }
    if (driver === null) driver = e.pointerId; else throwBalls();
  }, { passive: false });
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { if (mode === 'play' && !paused) player.targetX = toLogicalX(e.clientX); return; }
    const p = ptrs.get(e.pointerId); if (!p || paused || mode === 'over') return;
    e.preventDefault();
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.moved += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY;
    if (e.pointerId === driver) player.targetX += (dx / scale) * 1.3;
  }, { passive: false });
  function endPtr(e) {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId);
    if (e.pointerId === driver) driver = null;
    if (e.type === 'pointerup' && p.type !== 'mouse' && p.moved < 14 && performance.now() - p.t < 400 && mode === 'play' && !paused) throwBalls();
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  ['touchstart', 'touchmove', 'gesturestart', 'dblclick'].forEach(ev => document.addEventListener(ev, e => {
    if (e.target.closest && e.target.closest('button, a, .card')) return;
    if (ev === 'touchstart' && e.touches && e.touches.length < 2) return;
    e.preventDefault();
  }, { passive: false }));
  document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('.card'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', audioInit, { passive: true });
  window.addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; e.preventDefault(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault(); audioInit();
      if (mode === 'play' && !paused) throwBalls();
      else if (mode === 'title' || (mode === 'over' && overT <= 0)) startGame();
      else if (paused) setPaused(false);
    } else if (k === 'Enter') {
      if (mode === 'title' || (mode === 'over' && overT <= 0)) { audioInit(); startGame(); }
    } else if (k === 'p' || k === 'P' || k === 'Escape') { setPaused(!paused); }
  });
  window.addEventListener('keyup', e => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused) setPaused(true); });
  window.addEventListener('blur', () => { keys.left = keys.right = false; });

  const on = (id, fn) => $(id).addEventListener('click', e => { e.preventDefault(); audioInit(); fn(); });
  on('playBtn', startGame);
  on('againBtn', startGame);
  on('restartBtn', startGame);
  on('pauseBtn', () => setPaused(!paused));
  on('resumeBtn', () => setPaused(false));
  on('quitBtn', startAttract);
  on('titleBtn', startAttract);
  function syncToggles() {
    document.querySelectorAll('[data-toggle]').forEach(b => {
      const k = b.dataset.toggle; b.setAttribute('aria-pressed', String(!!settings[k]));
      b.querySelector('b').textContent = settings[k] ? 'On' : 'Off';
    });
  }
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); audioInit();
    const k = b.dataset.toggle; settings[k] = !settings[k]; store.set('settings', settings); syncToggles();
    if (k === 'buzz' && settings.buzz) { try { navigator.vibrate && navigator.vibrate(30); } catch (err) { /* none */ } }
  }));
  syncToggles();
  if (!('vibrate' in navigator)) document.querySelectorAll('[data-toggle=buzz]').forEach(b => { b.hidden = true; });

  // ---------- loop ----------
  let last = performance.now(), acc = 0;
  const STEP = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    if (!paused) { acc += dt; let n = 0; while (acc >= STEP && n < 14) { update(STEP); acc -= STEP; n++; } if (n === 14) acc = 0; }
    render();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();
  startAttract();
  renderHud();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sprites.clear(); });
  requestAnimationFrame(t0 => { last = t0; frame(t0); });

  // small hook for automated testing
  window.__aggie = {
    get state() { return { mode, paused, score, lives, level, remaining, balls: balls.length, drops: drops.length, H, best, effects: Object.assign({}, effects), player: Object.assign({}, player) }; },
    start: startGame, throwBalls, update, grid: () => grid, ballsRef: () => balls, setLevel(n) { level = n; buildLevel(n); resetBalls(); },
    applyPower, player
  };
})();
