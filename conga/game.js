/* Aggie Conga — a chain-shooter where No. 16 throws Aggies back into their own conga line.
   Aim with the dial at the bottom of the screen; tap its middle to throw. */
'use strict';
(() => {
  // ---------- constants ----------
  const W = 420, DECK = 184, R = 15, D = 30, GAP = D * 1.04 + 0.5;
  const ORANGE = '#BF5700', ORANGE_D = '#8f3f00', MAROON = '#500000', CREAM = '#f6f3ec';
  const SKINS = ['#f1c6a3', '#e0ac85', '#c98b5e', '#a86b45', '#7a4a2c', '#5a3520'];
  const NUMS = [52, 55, 62, 68, 71, 77, 90, 95, 99];
  // ?autoplay lets the demo player play a real game (used to check the game on screen).
  const AUTOPLAY = typeof location !== 'undefined' && /[?&]autoplay\b/.test(location.search || '');
  const GAIN = 0.9, AIM_MAX = 1.42, SHOT_V = 1000, PUSH_V = 640, PULL_V = 520;
  // Five kinds of sad Aggie. Each has its own badge colour so a match reads at a glance.
  const TYPES = [
    { id: 'yell', name: 'Yell Leader', color: '#f4c430', rim: '#8a6500', quips: ['whoop…', 'sad whoop', 'no more whoop'] },
    { id: 'cadet', name: 'Corps cadet', color: '#38b864', rim: '#155c2c', quips: ['at ease…', 'sir… yes sir…', 'dismissed'] },
    { id: 'sheep', name: 'Sheep', color: '#3b82f6', rim: '#173f8a', quips: ['BAA!', 'baa…', 'BAAA'] },
    { id: 'line', name: 'Lineman', color: '#ececec', rim: '#7d7d7d', quips: ['ow', 'my helmet', 'not again'] },
    { id: 'tuba', name: 'Tuba player', color: '#e2463f', rim: '#76150f', quips: ['wah wah…', 'oom… pah…', 'sad tuba'] }
  ];
  const POWERS = {
    run: { label: 'RUN', tag: 'RUN', color: '#a2521a', text: 'HAND IT OFF!' },
    blitz: { label: 'BLITZ', tag: 'BLITZ', color: '#2f3540', text: 'BLITZ!' },
    hail: { label: 'HAIL MARY', tag: 'HAIL', color: '#1d6fd8', text: 'HAIL MARY READY' },
    timeout: { label: 'TIMEOUT', tag: 'T/O', color: '#0e8064', text: 'TIMEOUT, LONGHORNS' },
    punt: { label: 'PUNT', tag: 'PUNT', color: '#6d3fd6', text: 'PUNT! BACK THEY GO' }
  };
  const CHIPS = {
    timeout: { label: 'TIMEOUT', color: '#0e8064' }, punt: { label: 'PUNT', color: '#6d3fd6' },
    reverse: { label: 'DIAL REVERSED', color: '#c99a00' }, holding: { label: 'NO SWAP', color: '#c99a00' },
    delay: { label: 'HURRY-UP', color: '#c99a00' }
  };
  // Tracks: points across the track area (x 0..1, y 0..1), smoothed into a curve. Every track
  // starts off the edge of the field and ends at the Longhorn end zone near the bottom.
  const TRACKS = {
    snake: [[-0.14, 0.04], [0.2, 0.04], [0.78, 0.04], [0.96, 0.17], [0.8, 0.31], [0.22, 0.31], [0.04, 0.47], [0.2, 0.63], [0.8, 0.63], [0.96, 0.79], [0.8, 0.95], [0.5, 0.97], [0.36, 0.97]],
    esses: [[1.14, 0.05], [0.7, 0.05], [0.25, 0.06], [0.05, 0.2], [0.2, 0.34], [0.55, 0.36], [0.92, 0.42], [0.95, 0.6], [0.7, 0.68], [0.3, 0.66], [0.06, 0.76], [0.14, 0.93], [0.45, 0.97], [0.66, 0.96]],
    zigzag: [[-0.14, 0.02], [0.4, 0.02], [0.84, 0.02], [0.97, 0.12], [0.84, 0.22], [0.16, 0.22], [0.03, 0.33], [0.16, 0.44], [0.84, 0.44], [0.97, 0.55], [0.84, 0.66], [0.16, 0.66], [0.03, 0.77], [0.16, 0.88], [0.6, 0.9], [0.86, 0.95]],
    spiral: [[-0.14, 0.04], [0.5, 0.04], [0.92, 0.08], [0.97, 0.45], [0.88, 0.86], [0.5, 0.97], [0.12, 0.86], [0.04, 0.5], [0.13, 0.22], [0.5, 0.2], [0.78, 0.3], [0.8, 0.6], [0.6, 0.72], [0.38, 0.66], [0.3, 0.5]]
  };
  const LEVELS = [
    { name: 'Midnight Conga', track: 'snake', kinds: 4, count: 52, speed: 24 },
    { name: 'Esses in the End Zone', track: 'esses', kinds: 4, count: 60, speed: 27 },
    { name: 'Corps Trip', track: 'zigzag', kinds: 5, count: 58, speed: 28 },
    { name: 'The Whirlpool', track: 'spiral', kinds: 5, count: 60, speed: 29 },
    { name: 'Sheep Country', track: 'snake', kinds: 5, count: 72, speed: 32 },
    { name: 'Band Practice', track: 'esses', kinds: 5, count: 80, speed: 34 },
    { name: 'Boot Camp', track: 'zigzag', kinds: 5, count: 84, speed: 36 },
    { name: 'Senior Day', track: 'spiral', kinds: 5, count: 90, speed: 38 }
  ];
  // Original sideline jokes in the spirit of the UT–A&M rivalry.
  const JOKES = [
    'Aggies stand the whole game. Nobody told them the seats fold down.',
    'Midnight Yell: practicing all night for a game they lose by noon.',
    'The Aggie submarine sank. Turns out screen doors leak.',
    'An Aggie tried to ice the kicker. He brought a cooler.',
    'Yell Leaders: five guys in white overalls who have never seen a touchdown up close.',
    'The Corps shined those boots for hours. Shame they end up face down.',
    'Fun fact: the sheep have the same record against Texas as the Aggies.',
    'How do you tell the sheep from the Aggies? The sheep are calmer about losing.',
    'Aggie math: eleven starters plus a twelfth man still equals a loss.',
    'Howdy! Also goodbye.',
    'Whoop! That’s Aggie for “we lost again.”',
    'An Aggie got lost in a corn maze. It was a parking lot.',
    'Gig ’em? Gig them.',
    'The Aggie playbook has two plays. Both are “stand up.”',
    'Aggie film study: they watched the replay and still think they won.',
    'College Station: more cows than comebacks.',
    'An Aggie conga line is just a two-minute drill that takes four hours.',
    'They finally formed a line nobody can break. Shame it’s a conga line.',
    'This is the longest drive the Aggies have put together all season.',
    'Somebody told the Aggies the end zone was a dance floor.',
    'The tuba section plays one song: the sound of a fourth-quarter collapse.',
    'Aggie offense: line up, shuffle left, punt.'
  ];
  const SCORED = [
    'They actually scored. Somebody check the replay.',
    'First Aggie touchdown of the year. Frame it.',
    'The conga line found the end zone. The offense never has.',
    'Even a conga line moves the ball better than their offense.'
  ];
  const CALLS = [
    { id: 'reverse', text: 'Roughing the Yell Leader', sub: 'Dial runs backward for 6 seconds' },
    { id: 'toomany', text: 'Too many Aggies on the field', sub: 'No flag on them, somehow' },
    { id: 'holding', text: 'Holding, No. 16', sub: 'No swapping for 8 seconds' },
    { id: 'review', text: 'Upon further review…', sub: 'Three Aggies were never down' },
    { id: 'pi', text: 'Pass interference on the football', sub: 'Your next two throws wobble' },
    { id: 'delay', text: 'Delay of game, Longhorns', sub: 'The line hurries up for 5 seconds' }
  ];
  // Level 1 deals out every new play early so the first game shows them all.
  const LEVEL1_POWERS = { 3: 'run', 9: 'blitz', 15: 'hail', 21: 'timeout', 28: 'punt', 36: 'run' };

  // ---------- helpers ----------
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aggieConga.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aggieConga.' + k, JSON.stringify(v)); } catch (e) { /* storage off */ } }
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
  const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // ---------- DOM ----------
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const stage = $('stage');
  const ui = {
    score: $('score'), level: $('level'), best: $('best'), lives: $('lives'), chips: $('chips'),
    banner: $('banner'), title: $('title'), pause: $('pause'), over: $('over'),
    overScore: $('overScore'), overBest: $('overBest'), overLevel: $('overLevel'), newBest: $('newBest'),
    titleBest: $('titleBest'), hud: $('hud'), tagline: $('tagline'), overJoke: $('overJoke')
  };

  // ---------- audio (synth only) ----------
  const settings = Object.assign({ sound: true, buzz: true }, store.get('settings', {}));
  let mode = 'title';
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
  const quiet = () => !actx || !settings.sound || mode === 'title';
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
    tick() { tone(1500, 0.018, 'square', 0.025); },
    throw() { tone(520, 0.13, 'sine', 0.09, 1300); noise(0.09, 0.06, 3000); },
    thud() { noise(0.06, 0.2, 700); tone(170, 0.07, 'triangle', 0.15, 120); },
    pop(n, c) { noise(0.22, 0.35, 1300); tone(520 + Math.min(c, 6) * 120, 0.16, 'triangle', 0.22, 260); if (n > 3) tone(880 + c * 120, 0.1, 'square', 0.06, null, 0.06); },
    combo(c) { [660, 880, 1175, 1568].slice(0, Math.min(4, c + 1)).forEach((f, i) => tone(f, 0.1, 'triangle', 0.16, null, i * 0.06)); },
    clack() { tone(900, 0.04, 'square', 0.06, 600); },
    swap() { tone(700, 0.05, 'triangle', 0.1, 950); },
    nope() { tone(220, 0.12, 'square', 0.06, 180); },
    power() { [660, 880, 1175].forEach((f, i) => tone(f, 0.1, 'triangle', 0.16, null, i * 0.06)); },
    lose() { tone(420, 0.55, 'sawtooth', 0.13, 70); noise(0.4, 0.12, 400); },
    clear() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i === 6 ? 0.4 : 0.12, 'triangle', 0.18, null, i * 0.1)); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, null, i * 0.2)); },
    whistle() { for (let i = 0; i < 3; i++) tone(2900, 0.12, 'sine', 0.12, 3100, i * 0.15); },
    baa() { tone(340, 0.18, 'sawtooth', 0.1, 300); tone(320, 0.32, 'sawtooth', 0.08, 240, 0.16); },
    whoop() { tone(380, 0.28, 'sine', 0.14, 820); },
    wahwah() { [330, 311, 294, 262].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.22, 'sawtooth', 0.09, i === 3 ? 230 : null, i * 0.22)); },
    crowd() { noise(0.9, 0.12, 900); },
    danger() { tone(180, 0.09, 'square', 0.08); }
  };
  function buzz(p) { if (!settings.buzz || mode === 'title') return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no haptics */ } }

  // ---------- art shared with Aggie Breaker ----------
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
  // Sad face: droopy brows, frown, a tear. X eyes once hit.
  function sadFace(g, cx, cy, dmg) {
    g.strokeStyle = '#1a0d08'; g.fillStyle = '#1a0d08'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(cx - 4.2, cy - 1.6); g.lineTo(cx - 1.4, cy - 2.8); g.moveTo(cx + 4.2, cy - 1.6); g.lineTo(cx + 1.4, cy - 2.8); g.stroke();
    if (dmg) {
      g.beginPath(); g.moveTo(cx - 3.6, cy - 0.8); g.lineTo(cx - 1.6, cy + 1.2); g.moveTo(cx - 1.6, cy - 0.8); g.lineTo(cx - 3.6, cy + 1.2);
      g.moveTo(cx + 1.6, cy - 0.8); g.lineTo(cx + 3.6, cy + 1.2); g.moveTo(cx + 3.6, cy - 0.8); g.lineTo(cx + 1.6, cy + 1.2); g.stroke();
    } else { circ(g, cx - 2.5, cy + 0.3, 0.95); g.fill(); circ(g, cx + 2.5, cy + 0.3, 0.95); g.fill(); }
    g.beginPath(); g.arc(cx, cy + 4.6, 2, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.fillStyle = '#5fb6ff';
    g.beginPath(); g.moveTo(cx + 3.4, cy + 1.2); g.quadraticCurveTo(cx + 5.2, cy + 4.2, cx + 3.4, cy + 4.6); g.quadraticCurveTo(cx + 1.8, cy + 4.2, cx + 3.4, cy + 1.2); g.fill();
    if (dmg) { g.beginPath(); g.moveTo(cx - 3.6, cy + 1.4); g.quadraticCurveTo(cx - 1.9, cy + 4.4, cx - 3.6, cy + 4.8); g.quadraticCurveTo(cx - 5.3, cy + 4.4, cx - 3.6, cy + 1.4); g.fill(); }
  }
  // Yell Leader: all-white overalls and shirt, no helmet, very sad.
  function drawYell(g, dmg, skin) {
    const cx = 22;
    rr(g, cx - 10, 31, 20, 12.5, 3); fs(g, '#fdfdfb', INK);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(cx - 0.6, 34, 1.2, 9.5);
    // drooping arms
    rr(g, cx - 17, 17, 7, 13, 3.5); fs(g, '#ffffff', INK); rr(g, cx + 10, 17, 7, 13, 3.5); fs(g, '#ffffff', INK);
    circ(g, cx - 13.5, 31.5, 3); fs(g, skin, INK, 1); circ(g, cx + 13.5, 31.5, 3); fs(g, skin, INK, 1);
    rr(g, cx - 12, 15, 24, 18, 5); fs(g, '#ffffff', INK);
    rr(g, cx - 7, 20, 14, 13, 2); fs(g, '#f1efe6', INK, 0.9);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; line(g, cx - 6, 20, cx - 9, 15.5); line(g, cx + 6, 20, cx + 9, 15.5);
    g.fillStyle = MAROON; g.fillRect(cx - 4, 23, 8, 2);
    // head + hair
    circ(g, cx, 9.5, 7.6); fs(g, skin, INK, 1.1);
    g.beginPath(); g.arc(cx, 9, 7.8, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(cx + 6, 6); g.lineTo(cx - 6, 6); g.closePath(); fs(g, '#4a2a17', null);
    sadFace(g, cx, 10.5, dmg);
    if (dmg) { g.fillStyle = 'rgba(70,110,40,.75)'; circ(g, cx - 6, 26, 2.6); g.fill(); circ(g, cx + 6, 38, 2.2); g.fill(); }
  }
  // Corps cadet: khaki shirt, service cap, tall brown boots, sad.
  function drawCadet(g, dmg, skin) {
    const cx = 22;
    rr(g, cx - 10, 29, 8.5, 15, 2.5); fs(g, '#6b3a1e', INK); rr(g, cx + 1.5, 29, 8.5, 15, 2.5); fs(g, '#6b3a1e', INK);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - 8, 31, 1.6, 10); g.fillRect(cx + 3.5, 31, 1.6, 10);
    rr(g, cx - 17, 16, 7, 14, 3.5); fs(g, '#c8b48a', INK); rr(g, cx + 10, 16, 7, 14, 3.5); fs(g, '#c8b48a', INK);
    circ(g, cx - 13.5, 31, 3); fs(g, skin, INK, 1); circ(g, cx + 13.5, 31, 3); fs(g, skin, INK, 1);
    rr(g, cx - 12, 15, 24, 16, 4); fs(g, '#c8b48a', INK);
    g.fillStyle = '#3b2d1a'; g.beginPath(); g.moveTo(cx - 1.4, 16); g.lineTo(cx + 1.4, 16); g.lineTo(cx + 1, 25); g.lineTo(cx, 27); g.lineTo(cx - 1, 25); g.closePath(); g.fill();
    g.fillStyle = '#1b1b1b'; g.fillRect(cx - 12, 28, 24, 2.6); g.fillStyle = '#e2b84a'; g.fillRect(cx - 2, 28, 4, 2.6);
    g.fillStyle = MAROON; g.fillRect(cx - 11, 18, 4, 3); g.fillRect(cx + 7, 18, 4, 3);
    circ(g, cx, 10.5, 7.2); fs(g, skin, INK, 1.1);
    // service cap
    g.beginPath(); g.ellipse(cx, 4.4, 9.4, 3.6, 0, 0, Math.PI * 2); fs(g, '#a89668', INK, 1);
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.ellipse(cx, 7.4, 6.6, 1.7, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#e2b84a'; circ(g, cx, 4.6, 1.3); g.fill();
    sadFace(g, cx, 11.2, dmg);
    if (dmg) { g.fillStyle = 'rgba(70,110,40,.75)'; circ(g, cx + 6, 22, 2.6); g.fill(); circ(g, cx - 7, 36, 2.2); g.fill(); }
  }
  // A sheep in a maroon bandana.
  function drawSheep(g, dmg) {
    const cx = 22;
    g.fillStyle = '#1b1b1b';
    [-9, -4, 4, 9].forEach(d => g.fillRect(cx + d - 1.3, 33, 2.6, 10.5));
    const puffs = [[cx - 11, 26, 7], [cx, 22.5, 8.5], [cx + 11, 26, 7], [cx - 7, 32, 7], [cx + 7, 32, 7], [cx, 30, 8.5], [cx - 4, 21, 6], [cx + 5, 21, 6]];
    g.lineWidth = 2.6; g.strokeStyle = INK;
    puffs.forEach(([x, y, r]) => { circ(g, x, y, r); g.stroke(); });
    puffs.forEach(([x, y, r]) => { circ(g, x, y, r); g.fillStyle = '#f7f4ea'; g.fill(); });
    g.fillStyle = 'rgba(0,0,0,.06)'; circ(g, cx + 6, 31, 6); g.fill();
    // head
    g.beginPath(); g.ellipse(cx - 13, 9, 3.8, 2, -0.5, 0, Math.PI * 2); fs(g, '#2a2a2a', null);
    g.beginPath(); g.ellipse(cx + 13, 9, 3.8, 2, 0.5, 0, Math.PI * 2); fs(g, '#2a2a2a', null);
    g.beginPath(); g.ellipse(cx, 12, 7, 8.5, 0, 0, Math.PI * 2); fs(g, '#2a2a2a', INK);
    circ(g, cx, 4.5, 5.2); fs(g, '#f7f4ea', INK, 1);
    g.fillStyle = MAROON; g.beginPath(); g.moveTo(cx - 8, 19); g.lineTo(cx + 8, 19); g.lineTo(cx, 25); g.closePath(); g.fill();
    g.fillStyle = '#fff';
    if (dmg) { g.strokeStyle = '#fff'; g.lineWidth = 1; line(g, cx - 4, 9, cx - 2, 11); line(g, cx - 2, 9, cx - 4, 11); line(g, cx + 2, 9, cx + 4, 11); line(g, cx + 4, 9, cx + 2, 11); }
    else { circ(g, cx - 3, 10, 1.6); g.fill(); circ(g, cx + 3, 10, 1.6); g.fill(); g.fillStyle = '#111'; circ(g, cx - 3, 10.4, 0.8); g.fill(); circ(g, cx + 3, 10.4, 0.8); g.fill(); }
    g.strokeStyle = '#999'; g.lineWidth = 1; g.beginPath(); g.arc(cx, 17.2, 1.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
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
  function drawRef(g) {
    const r = ref;
    g.save(); g.translate(r.x, r.y); g.scale(1.2, 1.2);
    g.beginPath(); g.ellipse(0, 15, 14, 4, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
    if (r.state === 'down') { g.translate(0, 12); g.rotate(r.rot); g.translate(0, -12); }
    const walking = r.state === 'in' || r.state === 'out';
    const step = walking ? Math.sin(r.t * 16) * 3 : 0;
    rr(g, -8, 1 + step * 0.4, 7, 14, 2.5); fs(g, '#151515', INK);
    rr(g, 1, 1 - step * 0.4, 7, 14, 2.5); fs(g, '#151515', INK);
    g.save(); rr(g, -11, -20, 22, 24, 5); g.clip();
    g.fillStyle = '#fff'; g.fillRect(-11, -20, 22, 24); g.fillStyle = '#151515';
    for (let i = -10; i < 12; i += 5) g.fillRect(i, -20, 2.5, 24);
    g.restore(); rr(g, -11, -20, 22, 24, 5); g.lineWidth = 1.3; g.strokeStyle = INK; g.stroke();
    g.lineCap = 'round'; g.strokeStyle = '#151515'; g.lineWidth = 6;
    const flagging = r.state === 'flag';
    const hx = flagging ? 13 + Math.sin(r.t * 12) * 3 : 15, hy = flagging ? -40 : -3;
    line(g, -10, -16, -15, -3); line(g, 10, -16, hx, hy);
    circ(g, -15, -2, 2.8); fs(g, '#d9a27a', INK, 1); circ(g, hx, hy, 2.8); fs(g, '#d9a27a', INK, 1);
    if (r.state !== 'down') {
      g.fillStyle = '#ffd400'; g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + 8, hy - 12, hx + 15, hy - 9); g.lineTo(hx + 11, hy + 3); g.quadraticCurveTo(hx + 6, hy + 2, hx, hy); g.closePath(); g.fill(); g.stroke();
    }
    circ(g, 0, -28, 8); fs(g, '#d9a27a', INK, 1.1);
    g.beginPath(); g.arc(0, -30, 8.4, Math.PI, 0); g.closePath(); fs(g, '#fff', INK, 1);
    g.fillStyle = '#fff'; g.fillRect(-11, -31.5, 7, 2.6);
    g.fillStyle = '#1a0d08'; circ(g, -2.8, -27, 1.1); g.fill(); circ(g, 2.8, -27, 1.1); g.fill();
    g.fillStyle = '#bfc4c9'; rr(g, -1.5, -24, 5, 3, 1.2); g.fill();
    if (r.state === 'down') {
      g.fillStyle = '#ffd84a';
      for (let i = 0; i < 3; i++) { circ(g, Math.cos(r.t * 6 + i * 2.1) * 10, -42 + Math.sin(r.t * 6 + i * 2.1) * 3, 1.8); g.fill(); }
    }
    g.restore();
  }
  // A small Longhorn teammate. dir 'up' = seen from behind carrying the ball, 'right' = running across.
  function drawMate(g, x, y, t_, dir, jersey, num) {
    const s = Math.sin(t_ * 22) * 3.5;
    g.save(); g.translate(x, y); g.scale(1.2, 1.2);
    g.beginPath(); g.ellipse(0, 16, 11, 3.5, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
    if (dir === 'right') g.rotate(0.14);
    rr(g, -7, 3 + s * 0.5, 6, 12, 2.5); fs(g, '#f7f7f4', INK, 1);
    rr(g, 1, 3 - s * 0.5, 6, 12, 2.5); fs(g, '#f7f7f4', INK, 1);
    g.lineCap = 'round'; g.strokeStyle = jersey === '#ffffff' ? '#e9e9e4' : jersey; g.lineWidth = 5.5;
    line(g, -9, -8, -12, 1 - s * 0.6); line(g, 9, -8, 12, 1 + s * 0.6);
    rr(g, -10, -12, 20, 18, 5); fs(g, jersey, INK, 1.2);
    g.font = '700 9px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = jersey === '#ffffff' ? ORANGE : '#fff'; g.fillText(String(num), 0, -2);
    circ(g, 0, -17, 7.5); fs(g, ORANGE, INK, 1.2);
    g.fillStyle = '#fff'; g.fillRect(-1.1, -24.5, 2.2, 12);
    if (dir === 'up') {
      g.save(); g.translate(10, -6); g.rotate(-0.6);
      g.beginPath(); g.ellipse(0, 0, 5, 3.2, 0, 0, Math.PI * 2); fs(g, '#7d3f18', '#2c1406', 1); g.restore();
    }
    g.restore();
  }

  // Tuba player: plumed band hat, maroon jacket, a brass sousaphone, very sad.
  function drawTuba(g, dmg, skin) {
    const cx = 22;
    rr(g, cx - 12, 15, 24, 20, 5); fs(g, MAROON, INK);
    g.fillStyle = '#e2b84a'; for (let i = 0; i < 3; i++) { circ(g, cx - 1, 19 + i * 4, 0.9); g.fill(); }
    g.lineWidth = 4; g.strokeStyle = '#b8862a'; g.beginPath(); g.ellipse(cx, 25, 14, 8, 0, 0.15, Math.PI * 1.25); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = '#f5d77a'; g.beginPath(); g.ellipse(cx, 25, 14, 8, 0, 0.3, Math.PI * 1.1); g.stroke();
    circ(g, cx + 12, 8, 8.5); fs(g, '#d9a83a', INK, 1.2); circ(g, cx + 12, 8, 5.4); fs(g, '#5a3d0a', null);
    circ(g, cx, 11, 7.2); fs(g, skin, INK, 1.1);
    rr(g, cx - 6.5, -2, 13, 8, 2); fs(g, MAROON, INK, 1); g.fillStyle = '#111'; g.fillRect(cx - 7, 4.6, 14, 1.8);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - 2.5, -3, 2.4, 4.2, -0.3, 0, Math.PI * 2); g.fill();
    sadFace(g, cx, 11.8, dmg);
  }

  // ---------- state ----------
  let H = 800, scale = 1, dpr = 1, pxScale = 1, fieldBottom = 616;
  const region = { x0: 22, x1: W - 22, y0: 26, y1: 500 };
  const shooter = { x: W / 2, y: 600 };
  const dial = { x: W / 2, y: 708, r: 66, hub: 30 };
  const swapB = { x: W - 58, y: 716, r: 31 };
  let paused = false;
  let score = 0, lives = 3, level = 1, best = store.get('best', 0) | 0;
  let chain = [], shots = [], parts = [], bodies = [], texts = [], rbs = [], blitz = null, ref = null;
  let spawnLeft = 0, spawnIdx = 0, lastType = -1, runLen = 0, forceNext = -1, kinds = 4, baseV = 24, uid = 0;
  let cur = 0, nxt = 1, hail = false, aim = 0, throwT = 0, wobble = 0, cooldown = 0, thrown = 0;
  const effects = { timeout: 0, punt: 0, reverse: 0, holding: 0, delay: 0, rush: 0 };
  let intro = true, refT = 0, callBag = [], refId = 0;
  let t = 0, shake = 0, bannerT = 0, clearT = 0, overT = 0, scoredT = 0, dangerT = 0, hintT = 0, levelT = 0, tickAcc = 0;
  let dialHeld = 0, hubHeld = 0, botT = 0, botAim = 0, hudDirty = true, chipT = 0;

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
  const TS = 2 * R + 4;
  function tokenSprite(tp, v, dmg) {
    return sprite('k' + tp + '_' + v + '_' + (dmg ? 1 : 0), TS, TS, g => {
      const c = TS / 2, ty = TYPES[tp];
      circ(g, c + 0.6, c + 1.4, R); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill();
      circ(g, c, c, R); g.fillStyle = ty.color; g.fill();
      g.save(); circ(g, c, c, R - 1.1); g.clip();
      const k = 0.8; g.translate(c - 22 * k, c - 19 * k); g.scale(k, k);
      const skin = SKINS[[1, 2, 4][v % 3]];
      if (tp === 0) drawYell(g, dmg, skin);
      else if (tp === 1) drawCadet(g, dmg, skin);
      else if (tp === 2) drawSheep(g, dmg);
      else if (tp === 3) drawAggie(g, 1, dmg, NUMS[(v * 4) % NUMS.length], skin);
      else drawTuba(g, dmg, skin);
      g.restore();
      g.save(); circ(g, c, c, R); g.clip();
      const hg = g.createLinearGradient(0, c - R, 0, c + 2); hg.addColorStop(0, 'rgba(255,255,255,.3)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hg; g.fillRect(0, 0, TS, c + 2); g.restore();
      circ(g, c, c, R - 1); g.lineWidth = 2.2; g.strokeStyle = ty.rim; g.stroke();
    });
  }

  // ---------- track ----------
  const PSTEP = 2;
  let pxs = null, pys = null, L = 0, curTrack = null, field = null;
  function crPt(p0, p1, p2, p3, u) {
    const tj = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5) || 1e-4;
    const t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
    const tt = t1 + (t2 - t1) * u;
    const L1 = (a, b, ta, tb) => [((tb - tt) * a[0] + (tt - ta) * b[0]) / (tb - ta), ((tb - tt) * a[1] + (tt - ta) * b[1]) / (tb - ta)];
    const A1 = L1(p0, p1, 0, t1), A2 = L1(p1, p2, t1, t2), A3 = L1(p2, p3, t2, t3);
    const B1 = L1(A1, A2, 0, t2), B2 = L1(A2, A3, t1, t3);
    return L1(B1, B2, t1, t2);
  }
  function buildPath(pts) {
    const P = pts.map(([x, y]) => [region.x0 + x * (region.x1 - region.x0), region.y0 + y * (region.y1 - region.y0)]);
    const n = P.length, dense = [];
    for (let i = 0; i < n - 1; i++) {
      const p1 = P[i], p2 = P[i + 1];
      const p0 = i ? P[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
      const p3 = i + 2 < n ? P[i + 2] : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
      for (let k = 0; k < 48; k++) dense.push(crPt(p0, p1, p2, p3, k / 48));
    }
    dense.push(P[n - 1]);
    const xs = [dense[0][0]], ys = [dense[0][1]];
    let need = PSTEP, px = dense[0][0], py = dense[0][1];
    for (let i = 1; i < dense.length; i++) {
      let [qx, qy] = dense[i];
      let seg = Math.hypot(qx - px, qy - py);
      while (seg >= need) {
        const k = need / seg;
        px += (qx - px) * k; py += (qy - py) * k;
        xs.push(px); ys.push(py);
        seg = Math.hypot(qx - px, qy - py); need = PSTEP;
      }
      need -= seg; px = qx; py = qy;
    }
    pxs = Float32Array.from(xs); pys = Float32Array.from(ys);
    L = (pxs.length - 1) * PSTEP;
  }
  const _p = { x: 0, y: 0, a: 0 };
  function posAt(s) {
    const n = pxs.length;
    if (s <= 0) {
      const a = Math.atan2(pys[1] - pys[0], pxs[1] - pxs[0]);
      _p.x = pxs[0] + Math.cos(a) * s; _p.y = pys[0] + Math.sin(a) * s; _p.a = a; return _p;
    }
    const f = s / PSTEP, i = Math.min(n - 2, Math.floor(f)), k = Math.min(1, f - i);
    _p.x = pxs[i] + (pxs[i + 1] - pxs[i]) * k; _p.y = pys[i] + (pys[i + 1] - pys[i]) * k;
    _p.a = Math.atan2(pys[i + 1] - pys[i], pxs[i + 1] - pxs[i]);
    return _p;
  }
  function strokePath(g, s0, s1) {
    const i0 = Math.max(0, Math.floor(s0 / PSTEP)), i1 = Math.min(pxs.length - 1, Math.ceil(s1 / PSTEP));
    g.beginPath(); g.moveTo(pxs[i0], pys[i0]);
    for (let i = i0 + 1; i <= i1; i += 2) g.lineTo(pxs[i], pys[i]);
    g.lineTo(pxs[i1], pys[i1]);
  }
  function buildField() {
    field = document.createElement('canvas');
    field.width = Math.ceil(W * pxScale); field.height = Math.ceil(fieldBottom * pxScale);
    const g = field.getContext('2d'); g.scale(pxScale, pxScale);
    const FH = fieldBottom;
    const bg = g.createLinearGradient(0, 0, 0, FH); bg.addColorStop(0, '#174f2a'); bg.addColorStop(1, '#1f6a36');
    g.fillStyle = bg; g.fillRect(0, 0, W, FH);
    for (let y = 0, i = 0; y < FH; y += 44, i++) { if (i % 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, y, W, 44); } }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
    for (let y = 40; y < FH; y += 88) { g.beginPath(); g.moveTo(10, y); g.lineTo(W - 10, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(3, 0, 3, FH); g.fillRect(W - 6, 0, 3, FH);
    [[30, -20], [W - 30, -20]].forEach(([x, y]) => {
      const lg = g.createRadialGradient(x, y, 4, x, y, 240); lg.addColorStop(0, 'rgba(255,250,220,.28)'); lg.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, FH);
    });
    if (!pxs) return;
    g.lineCap = 'round'; g.lineJoin = 'round';
    strokePath(g, 0, L); g.lineWidth = D + 13; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
    strokePath(g, 0, L); g.lineWidth = D + 8; g.strokeStyle = '#3a2c1b'; g.stroke();
    strokePath(g, 0, L); g.lineWidth = D - 2; g.strokeStyle = '#4c3a24'; g.stroke();
    // danger stretch before the end zone
    strokePath(g, Math.max(0, L - 8 * D), L); g.lineWidth = D + 8; g.strokeStyle = 'rgba(210,40,20,.32)'; g.stroke();
    g.setLineDash([3, 9]); strokePath(g, 0, L); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.12)'; g.stroke(); g.setLineDash([]);
    // the Longhorn end zone (burnt orange and white checks) where the line ends
    const ex = pxs[pxs.length - 1], ey = pys[pys.length - 1];
    g.save(); circ(g, ex, ey, 25); g.clip();
    for (let x = -25, i = 0; x < 25; x += 8, i++) for (let y = -25, j = 0; y < 25; y += 8, j++) { g.fillStyle = (i + j) % 2 ? ORANGE : '#fff'; g.fillRect(ex + x, ey + y, 8, 8); }
    g.restore();
    circ(g, ex, ey, 25); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    circ(g, ex, ey, 14); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill();
    // goalpost
    g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex, ey - 2); g.lineTo(ex, ey - 32); g.moveTo(ex - 13, ey - 32); g.lineTo(ex + 13, ey - 32);
    g.moveTo(ex - 13, ey - 32); g.lineTo(ex - 13, ey - 50); g.moveTo(ex + 13, ey - 32); g.lineTo(ex + 13, ey - 50); g.stroke();
  }

  // ---------- level flow ----------
  function levelInfo(n) {
    const i = (n - 1) % LEVELS.length, loop = Math.floor((n - 1) / LEVELS.length);
    return { def: LEVELS[i], loop };
  }
  function setupLevel() {
    const { def, loop } = levelInfo(level);
    curTrack = TRACKS[def.track]; buildPath(curTrack); buildField();
    chain = []; shots = []; rbs = []; blitz = null; ref = null;
    spawnLeft = def.count + loop * 14; spawnIdx = 0; lastType = -1; runLen = 0; forceNext = -1;
    kinds = def.kinds; baseV = def.speed + loop * 6;
    for (const k in effects) effects[k] = 0;
    intro = true; wobble = 0; hail = false; aim = 0; levelT = 0; scoredT = 0; thrown = 0;
    refT = level === 1 ? 5 : rand(12, 18);
    callBag = level === 1 ? CALLS.slice().reverse() : CALLS.slice().sort(() => Math.random() - 0.5);
    cur = (Math.random() * kinds) | 0; nxt = (Math.random() * kinds) | 0;
  }
  function genType() {
    let tp;
    if (lastType >= 0 && runLen < 3 && Math.random() < (level === 1 ? 0.5 : 0.42)) tp = lastType;
    else { do { tp = (Math.random() * kinds) | 0; } while (tp === lastType && kinds > 1); }
    return tp;
  }
  function makePiece(tp, s) {
    return { t: tp, s, v: (Math.random() * 3) | 0, pow: null, ins: 1, fx: 0, fy: 0, check: false, cc: 0, pc: -1, pullV: 0, x: -99, y: -99, id: ++uid };
  }
  function spawnOne(s) {
    const k = spawnIdx++;
    let tp = forceNext >= 0 ? forceNext : genType();
    forceNext = -1;
    runLen = tp === lastType ? runLen + 1 : 1; lastType = tp;
    const b = makePiece(tp, s);
    if (level === 1 && LEVEL1_POWERS[k]) { b.pow = LEVEL1_POWERS[k]; forceNext = tp; }
    else if (level > 1 && k > 4 && Math.random() < 0.05 && chain.filter(c => c.pow).length < 3) b.pow = pick(Object.keys(POWERS));
    chain.unshift(b); spawnLeft--;
  }
  function presentTypes() {
    const s = new Set();
    for (const b of chain) s.add(b.t);
    if (!s.size) for (let i = 0; i < kinds; i++) s.add(i);
    return s;
  }
  function handType() { return pick([...presentTypes()]); }
  function refreshHand() { const p = presentTypes(); if (!p.has(cur)) cur = handType(); if (!p.has(nxt)) nxt = handType(); }

  function startGame() {
    audioInit();
    score = 0; lives = 3; level = 1; mode = 'play'; paused = false;
    setupLevel(); bodies = []; parts = []; texts = [];
    showOverlay(null); showBanner(); hudDirty = true;
  }
  function startAttract() {
    mode = 'title'; paused = false; level = 1;
    setupLevel(); bodies = []; parts = []; texts = [];
    ui.titleBest.textContent = best ? 'Best ' + best.toLocaleString() : '';
    if (ui.tagline) ui.tagline.textContent = pick(JOKES);
    showOverlay('title'); hudDirty = true;
  }
  function showOverlay(name) {
    ['title', 'pause', 'over'].forEach(n => ui[n].classList.toggle('show', n === name));
    ui.hud.classList.toggle('dim', name === 'title');
  }
  function showBanner(extra) {
    const info = levelInfo(level);
    ui.banner.innerHTML = ''; ui.banner.classList.remove('flag');
    const a = document.createElement('small'); a.textContent = 'Level ' + level;
    const b = document.createElement('strong'); b.textContent = info.def.name;
    ui.banner.append(a, b);
    if (info.loop) { const c = document.createElement('small'); c.textContent = 'Overtime ' + info.loop + ': faster line'; ui.banner.append(c); }
    if (extra) { const c = document.createElement('em'); c.textContent = extra; ui.banner.prepend(c); }
    const j = document.createElement('p'); j.textContent = pick(JOKES); ui.banner.append(j);
    ui.banner.classList.add('show'); bannerT = 3.4;
  }
  function showCall(text, sub, tag) {
    ui.banner.innerHTML = '';
    const a = document.createElement('em'); a.textContent = tag || 'FLAG';
    const b = document.createElement('strong'); b.textContent = text;
    const c = document.createElement('small'); c.textContent = sub;
    ui.banner.append(a, b, c); ui.banner.classList.add('show', 'flag'); bannerT = 2.4;
  }
  function setPaused(p) {
    if (mode !== 'play' && mode !== 'clear' && mode !== 'scored') return;
    paused = p; showOverlay(p ? 'pause' : null);
    ptrs.clear(); keys.left = keys.right = false;
  }
  function aggiesScore() {
    mode = 'scored'; scoredT = 0; shots = []; rbs = []; blitz = null;
    if (ref && ref.state !== 'out') { ref.state = 'out'; ref.applied = true; ref.t = 0; }
    ui.banner.innerHTML = ''; ui.banner.classList.remove('flag');
    const a = document.createElement('em'); a.textContent = 'TOUCHDOWN… AGGIES?';
    const b = document.createElement('strong'); b.textContent = 'They reached the end zone';
    const c = document.createElement('p'); c.textContent = pick(SCORED);
    ui.banner.append(a, b, c); ui.banner.classList.add('show'); bannerT = 2.6;
    sfx.wahwah(); buzz([70, 50, 70]); shake = 10;
  }
  function loseLife() {
    lives--; hudDirty = true;
    if (lives <= 0) { gameOver(); return; }
    mode = 'play'; setupLevel(); showBanner('Run it back');
  }
  function gameOver() {
    mode = 'over'; overT = 0.8; sfx.over();
    const isBest = score > best;
    if (isBest) { best = score; store.set('best', best); }
    ui.overScore.textContent = score.toLocaleString();
    ui.overBest.textContent = best.toLocaleString();
    ui.overLevel.textContent = 'Reached level ' + level + ': ' + levelInfo(level).def.name;
    if (ui.overJoke) ui.overJoke.textContent = pick(JOKES);
    ui.newBest.hidden = !isBest || score === 0;
    hudDirty = true;
  }
  function levelClear() {
    if (mode === 'title') { setupLevel(); return; }
    mode = 'clear'; clearT = 2.4; shots = [];
    const bonus = 1000 + level * 250 + lives * 100;
    score += bonus; hudDirty = true;
    sfx.clear(); buzz([30, 40, 30, 40, 80]);
    texts.push({ x: W / 2, y: fieldBottom * 0.45, text: 'LINE BROKEN +' + bonus, life: 2, max: 2, size: 24, color: '#fff' });
    if (ref) { ref.state = 'out'; ref.applied = true; }
    for (let i = 0; i < 70; i++) parts.push(confetto(rand(20, W - 20), rand(-20, 40), [ORANGE, '#fff', MAROON]));
  }
  function nextLevel() { level++; mode = 'play'; setupLevel(); showBanner(); hudDirty = true; }

  // ---------- particles ----------
  function confetto(x, y, colors) {
    return { x, y, vx: rand(-140, 140), vy: rand(-260, -60), life: rand(0.8, 1.6), max: 1.6, color: pick(colors),
      size: rand(2.5, 5), rot: rand(0, 6), vr: rand(-12, 12), kind: 'c' };
  }
  function burst(x, y, n, colors) { for (let i = 0; i < n; i++) { if (parts.length < 420) parts.push(confetto(x, y, colors)); } }
  function puff(x, y) {
    for (let i = 0; i < 5; i++) parts.push({ x: x + rand(-6, 6), y: y + rand(-4, 4), vx: rand(-40, 40), vy: rand(-60, -10),
      life: 0.5, max: 0.5, color: 'rgba(120,170,80,', size: rand(3, 6), kind: 'd' });
  }
  function say(x, y, text, size, color, life) {
    if (texts.length > 9) texts.shift();
    texts.push({ x, y, text, life: life || 1, max: life || 1, size: size || 14, color: color || '#fff' });
  }

  // ---------- removing Aggies ----------
  // Takes pieces out of the line. The piece that ends up just past each new gap remembers the
  // combo level, so if the line snaps back together and matches, the chain reaction counts up.
  function removePieces(list, combo) {
    const set = new Set(list), out = [];
    let skipped = false;
    for (const b of chain) {
      if (set.has(b)) { skipped = true; continue; }
      if (skipped && out.length) b.pc = combo;
      skipped = false; out.push(b);
    }
    chain = out;
  }
  function knockOut(list, combo, how) {
    if (!list.length) return;
    const n = list.length;
    let pts;
    if (how === 'match') pts = (n * 25 + Math.max(0, n - 3) * 20) * (combo + 1);
    else pts = n * 30;
    score += pts; hudDirty = true;
    const mid = list[(n / 2) | 0];
    if (how === 'match') {
      say(mid.x, mid.y - 18, combo ? 'CHAIN x' + (combo + 1) + '  +' + pts : '+' + pts, combo ? 17 : 14, combo ? '#ffcf8a' : '#fff', 1.1);
      if (Math.random() < 0.75) say(mid.x, mid.y + 4, pick(TYPES[mid.t].quips), 13, '#ffe3c2', 0.9);
      sfx.pop(n, combo); if (combo) sfx.combo(combo);
      const tp = mid.t;
      if (tp === 2) sfx.baa(); else if (tp === 0) sfx.whoop(); else if (tp === 4 && Math.random() < 0.5) sfx.wahwah();
      buzz(combo ? [20, 30, 40] : 18); shake = Math.max(shake, 2 + n + combo * 2);
    }
    for (const b of list) {
      bodies.push({ img: tokenSprite(b.t, b.v, 1), x: b.x, y: b.y, vx: rand(-110, 110), vy: rand(-260, -160), rot: 0, vr: rand(-9, 9), life: 1.8 });
      burst(b.x, b.y, 6, [TYPES[b.t].color, '#fff', MAROON]);
    }
    const pows = list.filter(b => b.pow);
    removePieces(list, combo);
    pows.forEach(b => triggerPower(b.pow, b));
    refreshHand();
  }
  function runAround(i) {
    const tp = chain[i].t; let a = i, b = i;
    while (a > 0 && chain[a - 1].t === tp && chain[a].s - chain[a - 1].s <= GAP && chain[a - 1].ins >= 1) a--;
    while (b < chain.length - 1 && chain[b + 1].t === tp && chain[b + 1].s - chain[b].s <= GAP && chain[b + 1].ins >= 1) b++;
    return [a, b];
  }
  function checkAt(piece, combo) {
    const i = chain.indexOf(piece);
    if (i < 0) return false;
    const [a, b] = runAround(i);
    if (b - a + 1 >= 3) { knockOut(chain.slice(a, b + 1), combo, 'match'); return true; }
    return false;
  }

  // ---------- powers ----------
  function triggerPower(type, b) {
    sfx.power(); buzz(25);
    say(clamp(b.x, 80, W - 80), b.y - 30, POWERS[type].text, 16, '#ffe7b0', 1.4);
    if (type === 'run') {
      const front = chain.length ? chain[chain.length - 1].s : 0;
      rbs.push({ s: Math.min(L, front + D * 0.6), dist: 0, n: 0, t: 0, x: b.x, y: b.y });
      sfx.crowd();
    } else if (type === 'blitz') {
      blitz = { x: -70, y: b.y, t: 0, n: 0 }; sfx.crowd();
    } else if (type === 'hail') hail = true;
    else if (type === 'timeout') effects.timeout = 7;
    else if (type === 'punt') effects.punt = 2.4;
  }
  function updatePowers(dt) {
    for (const rb of rbs) {
      rb.t += dt; const mv = 470 * dt; rb.s -= mv; rb.dist += mv;
      const p = posAt(Math.max(0, rb.s)); rb.x = p.x; rb.y = p.y;
      if (Math.random() < 0.5) parts.push({ x: rb.x + rand(-6, 6), y: rb.y + 10, vx: rand(-30, 30), vy: rand(10, 50), life: 0.4, max: 0.4, color: 'rgba(120,170,80,', size: rand(2, 4), kind: 'd' });
      const hit = chain.filter(b => b.s >= 0 && b.ins >= 1 && Math.abs(b.s - rb.s) < R + 4);
      if (hit.length) { rb.n += hit.length; knockOut(hit, 0, 'run'); sfx.pop(1, 0); buzz(10); shake = Math.max(shake, 4); }
      if (rb.dist > D * 9 || rb.s < 0) {
        rb.done = true;
        say(clamp(rb.x, 80, W - 80), rb.y - 20, rb.n ? 'RUN! ' + rb.n + ' TACKLED' : 'RUN!', 17, '#ffcf8a', 1.3);
      }
    }
    rbs = rbs.filter(rb => !rb.done);
    if (blitz) {
      blitz.t += dt; blitz.x += 560 * dt;
      const hit = chain.filter(b => b.s >= 0 && b.ins >= 1 && Math.abs(b.y - blitz.y) < 27 && b.x < blitz.x + 16 && b.x > blitz.x - 70);
      if (hit.length) { blitz.n += hit.length; knockOut(hit, 0, 'blitz'); sfx.pop(2, 0); buzz(12); shake = Math.max(shake, 5); }
      if (blitz.x > W + 130) {
        if (blitz.n) say(W / 2, blitz.y + 28, 'SACK! ' + blitz.n + ' DOWN', 18, '#ffcf8a', 1.3);
        blitz = null;
      }
    }
  }

  // ---------- refs ----------
  const REF_BOX = { w: 34, top: 56, bot: 20 };
  function spawnRef() {
    const fromLeft = Math.random() < 0.5;
    if (!callBag.length) callBag = CALLS.slice().sort(() => Math.random() - 0.5);
    let call = callBag.pop();
    if (call.id === 'review' && chain.length && chain[chain.length - 1].s > L - 5 * D) call = CALLS[4];
    ref = { x: fromLeft ? -24 : W + 24, y: region.y1 + 4, tx: rand(60, W - 60), dir: fromLeft ? 1 : -1, state: 'in', t: 0, call, applied: false, rot: 0, id: ++refId, extra: 0 };
    sfx.whistle();
  }
  function hitRef(sh) {
    if (!ref || (ref.state !== 'in' && ref.state !== 'flag')) return false;
    const x0 = ref.x - REF_BOX.w / 2, x1 = ref.x + REF_BOX.w / 2, y0 = ref.y - REF_BOX.top, y1 = ref.y + REF_BOX.bot;
    const cx = clamp(sh.x, x0, x1), cy = clamp(sh.y, y0, y1);
    if ((sh.x - cx) ** 2 + (sh.y - cy) ** 2 > R * R) return false;
    overturn();
    ref.state = 'down'; ref.t = 0;
    score += 300; hudDirty = true;
    say(ref.x, ref.y - 64, 'REF DOWN! +300', 17, '#ffd400', 1.3);
    showCall('Call overturned', 'You bounced one off the ref', 'NO FLAG');
    sfx.thud(); sfx.crowd(); buzz(30); shake = Math.max(shake, 5);
    burst(ref.x, ref.y - 24, 12, ['#fff', '#111', '#ffd400']);
    return true;
  }
  function overturn() {
    if (ref.applied) {
      const c = ref.call.id;
      if (c === 'reverse') effects.reverse = 0;
      if (c === 'holding') effects.holding = 0;
      if (c === 'delay') effects.delay = 0;
      if (c === 'pi') wobble = 0;
      if (c === 'toomany') { spawnLeft = Math.max(0, spawnLeft - ref.extra); effects.rush = 0; }
      if (c === 'review') { const back = chain.filter(b => b.rev === ref.id); back.forEach(b => puff(b.x, b.y)); removePieces(back, 0); refreshHand(); }
    }
    ref.applied = true;
  }
  function applyCall(call) {
    if (mode !== 'play') return;
    showCall(call.text, call.sub);
    if (call.id === 'reverse') effects.reverse = 6;
    else if (call.id === 'holding') effects.holding = 8;
    else if (call.id === 'delay') effects.delay = 5;
    else if (call.id === 'pi') wobble = 2;
    else if (call.id === 'toomany') { spawnLeft += 5; ref.extra = 5; effects.rush = 1.3; }
    else if (call.id === 'review') {
      let s = chain.length ? chain[chain.length - 1].s : 0;
      for (let k = 0; k < 3 && s + D < L - 3 * D; k++) {
        s += D;
        const b = makePiece((Math.random() * kinds) | 0, s); b.rev = ref.id;
        const p = posAt(s); b.x = p.x; b.y = p.y;
        chain.push(b); puff(b.x, b.y); burst(b.x, b.y, 6, [MAROON, '#fff']);
      }
    }
    sfx.whistle(); buzz([20, 30, 20]);
  }
  function updateRef(dt) {
    if (!ref) {
      if (mode === 'play' && !intro && chain.length > 6) { refT -= dt; if (refT <= 0) spawnRef(); }
      return;
    }
    ref.t += dt;
    if (ref.state === 'in') {
      ref.x += ref.dir * 240 * dt;
      if ((ref.dir > 0 && ref.x >= ref.tx) || (ref.dir < 0 && ref.x <= ref.tx)) { ref.state = 'flag'; ref.t = 0; }
    } else if (ref.state === 'flag') {
      if (ref.t > 1.1 && !ref.applied) { ref.applied = true; applyCall(ref.call); }
      if (ref.t > 2.1) { ref.state = 'out'; ref.t = 0; ref.dir = ref.x < W / 2 ? -1 : 1; }
    } else if (ref.state === 'down') {
      ref.rot = Math.min(Math.PI / 2, ref.t * 7) * ref.dir;
      if (ref.t > 1.3) { ref.state = 'out'; ref.t = 0; ref.rot = 0; ref.dir = ref.x < W / 2 ? -1 : 1; }
    } else {
      ref.x += ref.dir * 260 * dt;
      if (ref.x < -40 || ref.x > W + 40) { ref = null; refT = level === 1 ? rand(7, 10) : rand(14, 22); }
    }
  }

  // ---------- shooting ----------
  function pivot() { return [shooter.x, shooter.y - 50]; }
  function launchPos(a) { const [px, py] = pivot(); return [px + Math.sin(a) * 34, py - Math.cos(a) * 34]; }
  function fire(force) {
    if (!force && (mode !== 'play' || paused)) return false;
    if (cooldown > 0) return false;
    let a = aim;
    if (wobble > 0) { a += (Math.random() < 0.5 ? -1 : 1) * rand(0.12, 0.22); wobble--; }
    const [lx, ly] = launchPos(aim);
    shots.push({ x: lx, y: ly, dx: Math.sin(a), dy: -Math.cos(a), t: cur, hail, spin: 0 });
    if (hail) hail = false; else { cur = nxt; nxt = handType(); }
    throwT = 0.25; cooldown = 0.2; thrown++;
    sfx.throw(); buzz(8);
    return true;
  }
  function swap() {
    if (mode !== 'play' || paused) return;
    if (effects.holding > 0) { sfx.nope(); buzz(30); say(swapB.x - 30, swapB.y - 56, 'HOLDING: NO SWAP', 13, '#ffd400', 1); return; }
    const k = cur; cur = nxt; nxt = k; sfx.swap(); buzz(6);
  }
  function turn(da) {
    const before = aim;
    aim = clamp(aim + da * GAIN * (effects.reverse > 0 ? -1 : 1), -AIM_MAX, AIM_MAX);
    tickAcc += Math.abs(aim - before);
    if (tickAcc > 0.09) { tickAcc = 0; sfx.tick(); buzz(3); }
  }
  function insertShot(sh, b) {
    const j = chain.indexOf(b);
    const p = posAt(b.s);
    const along = (sh.x - p.x) * Math.cos(p.a) + (sh.y - p.y) * Math.sin(p.a);
    const piece = makePiece(sh.t, along >= 0 ? b.s + D : b.s);
    piece.ins = 0; piece.fx = sh.x; piece.fy = sh.y; piece.x = sh.x; piece.y = sh.y;
    chain.splice(along >= 0 ? j + 1 : j, 0, piece);
    sfx.thud(); buzz(6);
  }
  function hailHit(b) {
    const i = chain.indexOf(b);
    const [a, z] = runAround(i);
    say(b.x, b.y - 30, 'HAIL MARY!', 18, '#9cc7ff', 1.2);
    knockOut(chain.slice(a, z + 1), 0, 'match');
    burst(b.x, b.y, 18, ['#fff', ORANGE, '#9cc7ff']);
  }
  function updateShots(dt) {
    for (const sh of shots) {
      sh.spin += dt * 20;
      const dist = SHOT_V * dt, n = Math.ceil(dist / 5), step = dist / n;
      for (let i = 0; i < n && !sh.dead; i++) {
        sh.x += sh.dx * step; sh.y += sh.dy * step;
        if (sh.x < -20 || sh.x > W + 20 || sh.y < -20 || sh.y > fieldBottom) { sh.dead = true; break; }
        if (hitRef(sh)) { sh.dead = true; break; }
        const lim = (D * 0.9) ** 2;
        for (const b of chain) {
          if (b.s < 0) continue;
          if ((b.x - sh.x) ** 2 + (b.y - sh.y) ** 2 < lim) {
            sh.dead = true;
            if (sh.hail) hailHit(b); else insertShot(sh, b);
            break;
          }
        }
      }
    }
    shots = shots.filter(s => !s.dead);
  }

  // ---------- the conga line ----------
  function speedMult() {
    let m = 1;
    if (intro) m = 9;
    if (effects.rush > 0) m = Math.max(m, 4.5);
    if (effects.delay > 0) m *= 2.1;
    if (effects.timeout > 0) m *= 0.25;
    const front = chain.length ? chain[chain.length - 1].s : 0;
    if (!intro && front > L - 7 * D) m *= 0.6;
    // when the line has been knocked way back, hustle the next Aggies out instead of a slow trickle
    if (!intro && spawnLeft > 0 && front < L * 0.2 && effects.timeout <= 0) m = Math.max(m, 4);
    return m;
  }
  function updateChain(dt) {
    if (spawnLeft > 0) {
      if (!chain.length) spawnOne(-D);
      while (spawnLeft > 0 && chain[0].s >= 0) spawnOne(chain[0].s - D);
    }
    if (!chain.length) return;
    const starts = [0];
    for (let i = 1; i < chain.length; i++) {
      if (chain[i].s - chain[i - 1].s > GAP) starts.push(i);
      else if (chain[i].pc >= 0 && !chain[i].check) chain[i].pc = -1;
    }
    const end0 = starts.length > 1 ? starts[1] : chain.length;
    if (effects.punt > 0 && !intro) { if (chain[0].s > -2 * D) for (let i = 0; i < end0; i++) chain[i].s -= 160 * dt; }
    else chain[0].s += baseV * speedMult() * dt;
    // a gap whose two ends match pulls the front part back; when they meet, check for a match
    for (let k = 1; k < starts.length; k++) {
      const i0 = starts[k], i1 = k + 1 < starts.length ? starts[k + 1] : chain.length;
      const a = chain[i0 - 1], b = chain[i0];
      if (a.t === b.t && a.ins >= 1 && b.ins >= 1) {
        b.pullV = Math.min(PULL_V * 1.6, (b.pullV || 150) + 1000 * dt);
        let mv = b.pullV * dt, contact = false;
        const room = b.s - (a.s + D);
        if (mv >= room) { mv = room; contact = true; }
        for (let i = i0; i < i1; i++) chain[i].s -= mv;
        if (contact) { b.pullV = 0; b.check = true; b.cc = b.pc >= 0 ? b.pc + 1 : 1; b.pc = -1; sfx.clack(); }
      } else b.pullV = 0;
    }
    for (let i = 1; i < chain.length; i++) {
      const ov = chain[i - 1].s + D - chain[i].s;
      if (ov > 0) chain[i].s += Math.min(ov, (ov > 6 ? PUSH_V : 3000) * dt);
    }
    for (const b of chain) {
      const p = posAt(b.s);
      if (b.ins < 1) {
        b.ins = Math.min(1, b.ins + dt / 0.11);
        const e = 1 - (1 - b.ins) * (1 - b.ins);
        b.x = b.fx + (p.x - b.fx) * e; b.y = b.fy + (p.y - b.fy) * e;
        if (b.ins >= 1) { b.check = true; b.cc = 0; }
      } else { b.x = p.x; b.y = p.y; }
    }
    for (const b of chain.slice()) if (b.check) { b.check = false; checkAt(b, b.cc); }
    if (intro && chain.length && (chain[chain.length - 1].s > L * 0.3 || spawnLeft === 0)) intro = false;
  }

  // ---------- bot (title screen demo, also used by tests) ----------
  function botPlan() {
    const [px, py] = pivot(), lim2 = (D * 0.9) ** 2;
    let bestPlan = null;
    for (let a = -AIM_MAX; a <= AIM_MAX; a += 0.015) {
      const dx = Math.sin(a), dy = -Math.cos(a), ox = px + dx * 34, oy = py + dy * 34;
      let tmin = Infinity, hit = null;
      for (const b of chain) {
        if (b.s < 0) continue;
        const rx = b.x - ox, ry = b.y - oy, tp = rx * dx + ry * dy;
        if (tp <= 0) continue;
        const perp = rx * rx + ry * ry - tp * tp;
        if (perp > lim2) continue;
        const th = tp - Math.sqrt(lim2 - perp);
        if (th < tmin) { tmin = th; hit = b; }
      }
      if (!hit) continue;
      const [i0, i1] = runAround(chain.indexOf(hit));
      const grp = i1 - i0 + 1;
      [[cur, false], [nxt, true]].forEach(([tp, sw]) => {
        let v = hit.s / L;
        if (hail && !sw) v += grp * 3 + 2;
        else if (tp === hit.t) v += grp >= 2 ? 10 + grp : 3;
        if (sw) v -= 0.5;
        if (!bestPlan || v > bestPlan.v) bestPlan = { a, sw, v };
      });
    }
    return bestPlan;
  }
  function botAct(dt, force) {
    botT -= dt;
    if (botT > 0 || cooldown > 0 || !chain.length) return;
    const p = botPlan();
    if (!p) { botT = 0.2; return; }
    if (p.sw && effects.holding <= 0) { const k = cur; cur = nxt; nxt = k; }
    botAim = p.a;
    aim = p.a; fire(force); botT = mode === 'title' || AUTOPLAY ? 0.65 : 0.05;
  }

  // ---------- update ----------
  function update(dt) {
    t += dt;
    for (const k in effects) if (effects[k] > 0) effects[k] = Math.max(0, effects[k] - dt);
    throwT = Math.max(0, throwT - dt); cooldown = Math.max(0, cooldown - dt); hintT = Math.max(0, hintT - dt);
    if (mode === 'play' || mode === 'title') {
      levelT += dt;
      if (mode === 'title' || (AUTOPLAY && !paused)) botAct(dt, true);
      updateChain(dt);
      updateShots(dt);
      updatePowers(dt);
      if (mode === 'play') updateRef(dt); else ref = null;
      if (chain.length && chain[chain.length - 1].s >= L - 1) {
        if (mode === 'title') setupLevel(); else aggiesScore();
      } else if (spawnLeft <= 0 && !chain.length && (mode === 'play' || mode === 'title')) levelClear();
      // danger drumbeat
      if (mode === 'play' && chain.length) {
        const left = L - chain[chain.length - 1].s;
        if (left < 7 * D) { dangerT -= dt; if (dangerT <= 0) { sfx.danger(); dangerT = 0.25 + left / (7 * D) * 0.6; } }
      }
    } else if (mode === 'scored') {
      scoredT += dt;
      for (const b of chain) { b.s += 620 * dt; const p = posAt(Math.min(b.s, L)); b.x = p.x; b.y = p.y; }
      chain = chain.filter(b => b.s < L);
      if (ref) updateRef(dt);
      if (scoredT > 2.4) loseLife();
    } else if (ref) updateRef(dt);

    for (const p of parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'c') { p.vy += 520 * dt; p.vx *= 0.99; p.rot += p.vr * dt; }
      else if (p.kind === 'd') { p.vy += 60 * dt; }
    }
    parts = parts.filter(p => p.life > 0 && p.y < H + 20);
    for (const o of bodies) { o.life -= dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; }
    bodies = bodies.filter(o => o.life > 0 && o.y < H + 60);
    for (const x of texts) { x.life -= dt; x.y -= 28 * dt; }
    texts = texts.filter(x => x.life > 0);
    shake = Math.max(0, shake - dt * 30);
    if (mode === 'clear') { clearT -= dt; if (clearT <= 0) nextLevel(); }
    if (mode === 'over' && overT > 0) { overT -= dt; if (overT <= 0) showOverlay('over'); }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) ui.banner.classList.remove('show'); }
    // keyboard turning
    if (mode === 'play' && !paused) { if (keys.left) turn(-2.2 * dt / GAIN); if (keys.right) turn(2.2 * dt / GAIN); }
    chipT -= dt; if (chipT <= 0) { chipT = 0.2; renderChips(); }
    if (hudDirty) renderHud();
  }

  // ---------- render ----------
  function drawShooter(g) {
    const x = shooter.x, y = shooter.y - 47, pw = 80, tw = 50;
    g.beginPath(); g.ellipse(x, y + 47, 34, 6, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
    [-1, 1].forEach(s => {
      rr(g, x + s * 8 - 6.5, y + 26, 13, 17, 4); fs(g, '#f7f7f4', INK);
      g.fillStyle = ORANGE; g.fillRect(x + s * 8 + (s > 0 ? 4 : -6.5), y + 27, 2.5, 13);
      rr(g, x + s * 8 - 6, y + 41, 12, 6, 3); fs(g, '#1b1b1b', null);
    });
    const lean = aim * 0.22;
    g.save(); g.translate(x, y + 28); g.rotate(lean); g.translate(-x, -(y + 28));
    rr(g, x - tw / 2, y + 1, tw, 30, 7); fs(g, ORANGE, INK, 1.4);
    rr(g, x - pw / 2, y - 5, pw, 15, 7.5); fs(g, ORANGE, INK, 1.4);
    g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x - pw / 2 + 4, y - 3.5, pw - 8, 4, 2); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - pw / 2 + 3, y + 4, 9, 2.4); g.fillRect(x + pw / 2 - 12, y + 4, 9, 2.4);
    g.font = '700 17px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = ORANGE_D; g.strokeText('16', x, y + 19); g.fillStyle = '#fff'; g.fillText('16', x, y + 19);
    rr(g, x - 5, y - 9, 10, 8, 3); fs(g, '#c98b5e', INK, 1);
    circ(g, x, y - 13, 12.5); fs(g, ORANGE, INK, 1.5);
    g.fillStyle = '#fff'; g.fillRect(x - 1.6, y - 25.3, 3.2, 21);
    circ(g, x - 4.5, y - 18, 3.5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill();
    g.restore();
    // both arms up, holding the next Aggie toward the aim
    const [hx0, hy0] = launchPos(aim);
    const push = throwT > 0 ? Math.sin((throwT / 0.25) * Math.PI) * 10 : 0;
    const hx = hx0 + Math.sin(aim) * push, hy = hy0 - Math.cos(aim) * push;
    const cl = Math.cos(lean), sl = Math.sin(lean);
    g.lineCap = 'round';
    [-1, 1].forEach(s => {
      const ox = s * (pw / 2 - 8), oy = 3 - 28;
      const sx = x + ox * cl - oy * sl, sy = y + 28 + ox * sl + oy * cl;
      const tx = hx + s * 9, ty = hy + 6;
      const ex = (sx + tx) / 2 + s * 8, ey = (sy + ty) / 2 + 4;
      g.strokeStyle = INK; g.lineWidth = 10; line(g, sx, sy, ex, ey); g.lineWidth = 8.5; line(g, ex, ey, tx, ty);
      g.strokeStyle = ORANGE; g.lineWidth = 8; line(g, sx, sy, ex, ey);
      g.strokeStyle = '#c98b5e'; g.lineWidth = 6.5; line(g, ex, ey, tx, ty);
    });
    if (mode === 'play' || mode === 'title') {
      if (throwT < 0.12 || hail) {
        if (hail) drawFootball(g, hx, hy, aim - Math.PI / 2, t * 3, false, 1.25);
        else g.drawImage(tokenSprite(cur, 0, 0), hx - TS / 2, hy - TS / 2, TS, TS);
      }
    }
  }
  function drawAimGuide(g) {
    if (mode !== 'play' || paused) return;
    const [lx, ly] = launchPos(aim), dx = Math.sin(aim), dy = -Math.cos(aim);
    g.save(); g.setLineDash([6, 7]); g.lineDashOffset = -t * 30;
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lx + dx * 20, ly + dy * 20); g.lineTo(lx + dx * 105, ly + dy * 105); g.stroke();
    g.restore();
    const ax = lx + dx * 112, ay = ly + dy * 112;
    g.beginPath(); g.moveTo(ax + dx * 8, ay + dy * 8); g.lineTo(ax - dy * 6, ay + dx * 6); g.lineTo(ax + dy * 6, ay - dx * 6); g.closePath();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  }
  function drawPowerTag(g, b) {
    const p = POWERS[b.pow], pulse = 1 + Math.sin(t * 7 + b.id) * 0.5;
    circ(g, b.x, b.y, R + 2 + pulse); g.lineWidth = 3; g.strokeStyle = p.color; g.stroke();
    circ(g, b.x, b.y, R + 2 + pulse); g.lineWidth = 1; g.strokeStyle = '#fff'; g.stroke();
    g.font = '700 9px ' + NUM_FONT; const w = g.measureText(p.tag).width + 8;
    rr(g, b.x - w / 2, b.y - R - 14, w, 11, 5.5); fs(g, p.color, '#fff', 1);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.tag, b.x, b.y - R - 8.2);
  }
  function drawDeck(g) {
    const y0 = fieldBottom;
    const bg = g.createLinearGradient(0, y0, 0, H); bg.addColorStop(0, '#0d1a10'); bg.addColorStop(1, '#040805');
    g.fillStyle = bg; g.fillRect(0, y0, W, H - y0);
    g.fillStyle = ORANGE; g.fillRect(0, y0, W, 3);
    const { x, y, r, hub } = dial;
    // scale on the bezel showing the full aim range
    const rng = AIM_MAX / GAIN;
    circ(g, x, y, r + 14); fs(g, '#161c17', 'rgba(255,255,255,.14)', 1.5);
    g.beginPath(); g.arc(x, y, r + 8, -Math.PI / 2 - rng, -Math.PI / 2 + rng); g.lineWidth = 3; g.strokeStyle = 'rgba(191,87,0,.55)'; g.stroke();
    for (let i = -6; i <= 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * rng;
      g.beginPath(); g.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4)); g.lineTo(x + Math.cos(a) * (r + (i % 3 ? 9 : 12)), y + Math.sin(a) * (r + (i % 3 ? 9 : 12)));
      g.lineWidth = i ? 1.5 : 3; g.strokeStyle = i ? 'rgba(255,255,255,.35)' : '#fff'; g.stroke();
    }
    // the knob itself: knurled grip that turns with your thumb
    const kg = g.createRadialGradient(x - 18, y - 22, 6, x, y, r);
    kg.addColorStop(0, dialHeld ? '#5a6158' : '#4a5049'); kg.addColorStop(1, '#1d211e');
    circ(g, x, y, r); fs(g, kg, dialHeld ? '#ffcf8a' : 'rgba(0,0,0,.7)', dialHeld ? 2.5 : 2);
    const rot = aim / GAIN;
    for (let i = 0; i < 28; i++) {
      const a = rot + (i / 28) * Math.PI * 2;
      g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 15), y + Math.sin(a) * (r - 15)); g.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
      g.lineWidth = 3.2; g.strokeStyle = 'rgba(255,255,255,.16)'; g.stroke();
    }
    const pa = -Math.PI / 2 + rot;
    g.beginPath(); g.moveTo(x + Math.cos(pa) * (r - 2), y + Math.sin(pa) * (r - 2));
    g.lineTo(x + Math.cos(pa - 0.16) * (r - 19), y + Math.sin(pa - 0.16) * (r - 19)); g.lineTo(x + Math.cos(pa + 0.16) * (r - 19), y + Math.sin(pa + 0.16) * (r - 19));
    g.closePath(); g.fillStyle = '#ff8a2a'; g.fill();
    // thumb grooves, so it reads as something to turn
    g.font = '700 10px ' + NUM_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.fillText('↺', x - r + 9, y + 2); g.fillText('↻', x + r - 9, y + 2);
    // the hub: throw button
    const hg = g.createLinearGradient(0, y - hub, 0, y + hub);
    hg.addColorStop(0, hubHeld ? '#c24f00' : '#ef7a1f'); hg.addColorStop(1, hubHeld ? '#7a3600' : ORANGE);
    circ(g, x, y + (hubHeld ? 1 : 0), hub); fs(g, hg, '#fff', 2);
    g.font = '400 12px ' + NUM_FONT; g.lineWidth = 3; g.strokeStyle = 'rgba(80,30,0,.7)';
    g.strokeText('THROW', x, y + 1 + (hubHeld ? 1 : 0)); g.fillStyle = '#fff'; g.fillText('THROW', x, y + 1 + (hubHeld ? 1 : 0));
    if (effects.reverse > 0) { circ(g, x, y, r + 1); g.lineWidth = 3; g.setLineDash([8, 6]); g.lineDashOffset = t * 40; g.strokeStyle = '#ffd400'; g.stroke(); g.setLineDash([]); }
    // swap: shows the next Aggie
    const sb = swapB, lock = effects.holding > 0;
    circ(g, sb.x, sb.y, sb.r); fs(g, '#1b221c', lock ? '#ffd400' : 'rgba(255,255,255,.3)', 2);
    g.save(); g.translate(sb.x, sb.y - 4); g.scale(1.3, 1.3); g.drawImage(tokenSprite(nxt, 0, 0), -TS / 2, -TS / 2, TS, TS); g.restore();
    g.font = '400 11px ' + NUM_FONT; g.fillStyle = lock ? '#ffd400' : '#ffd9b0';
    g.fillText(lock ? 'HOLDING' : 'SWAP', sb.x, sb.y + sb.r + 11);
    if (lock) { g.strokeStyle = '#ffd400'; g.lineWidth = 3; line(g, sb.x - 20, sb.y - 20, sb.x + 20, sb.y + 20); }
    // how many Aggies are left in the line
    const left = spawnLeft + chain.length;
    g.font = '400 30px ' + NUM_FONT; g.fillStyle = '#fff'; g.fillText(String(left), 58, dial.y - 2);
    g.font = '600 13px "Barlow Condensed", system-ui, sans-serif'; g.fillStyle = '#b9c4b6'; g.fillText('AGGIES LEFT', 58, dial.y + 22);
    if (hail) { g.font = '400 11px ' + NUM_FONT; g.fillStyle = '#9cc7ff'; g.fillText('HAIL MARY', 58, dial.y - 32); }
  }
  function render() {
    ctx.setTransform(pxScale, 0, 0, pxScale, 0, 0);
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.4, rand(-shake, shake) * 0.4);
    if (field) ctx.drawImage(field, 0, 0, W, fieldBottom);
    // the line, bobbing like a conga
    for (const b of chain) {
      if (b.s < -R) continue;
      const bob = b.ins >= 1 ? Math.sin(t * 9 + b.s * 0.21) * 1.3 : 0;
      ctx.drawImage(tokenSprite(b.t, b.v, 0), b.x - TS / 2, b.y - TS / 2 + bob, TS, TS);
    }
    for (const b of chain) if (b.pow && b.s >= 0) drawPowerTag(ctx, b);
    for (const rb of rbs) drawMate(ctx, rb.x, rb.y, rb.t, 'up', ORANGE, 22);
    if (blitz) for (let i = 0; i < 4; i++) drawMate(ctx, blitz.x - i * 30, blitz.y + (i % 2 ? -6 : 6), blitz.t + i * 0.3, 'right', '#ffffff', [90, 55, 44, 97][i]);
    for (const o of bodies) {
      ctx.save(); ctx.globalAlpha = clamp(o.life / 0.6, 0, 1);
      ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.drawImage(o.img, -TS / 2, -TS / 2, TS, TS); ctx.restore();
    }
    if (ref) drawRef(ctx);
    drawAimGuide(ctx);
    drawShooter(ctx);
    for (const sh of shots) {
      if (sh.hail) drawFootball(ctx, sh.x, sh.y, Math.atan2(sh.dy, sh.dx), sh.spin, true, 1.2);
      else { ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.spin * 0.3); ctx.drawImage(tokenSprite(sh.t, 0, 0), -TS / 2, -TS / 2, TS, TS); ctx.restore(); }
    }
    for (const p of parts) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.kind === 'c') {
        ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
      } else {
        circ(ctx, p.x, p.y, p.size * (1.4 - a * 0.4)); ctx.fillStyle = p.color + (a * 0.5) + ')'; ctx.fill();
      }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const x of texts) {
      ctx.globalAlpha = clamp(x.life / x.max * 1.5, 0, 1);
      ctx.font = '700 ' + x.size + 'px ' + NUM_FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,10,0,.75)'; const tx = clamp(x.x, 70, W - 70); ctx.strokeText(x.text, tx, x.y);
      ctx.fillStyle = x.color; ctx.fillText(x.text, tx, x.y);
    }
    ctx.globalAlpha = 1;
    // first-game coaching, and a nudge if you tap the field instead of the dial
    if (mode === 'play' && !paused && (hintT > 0 || (level === 1 && thrown < 2 && levelT > 3.6 && bannerT <= 0))) {
      const msg = hintT > 0 ? 'AIM WITH THE DIAL, NOT YOUR FINGER' : thrown ? 'TAP THE MIDDLE TO THROW ↓' : 'TURN THE DIAL TO AIM ↓';
      const hy = fieldBottom * 0.5;
      ctx.font = '700 15px ' + NUM_FONT; const w = ctx.measureText(msg).width + 26;
      ctx.globalAlpha = 0.88; rr(ctx, W / 2 - w / 2, hy - 16, w, 32, 16); fs(ctx, 'rgba(5,10,6,.82)', '#ffcf8a', 1.5);
      ctx.globalAlpha = 0.75 + Math.sin(t * 5) * 0.25; ctx.fillStyle = '#fff'; ctx.fillText(msg, W / 2, hy + 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawDeck(ctx);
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
      for (let i = 0; i < lv; i++) ui.lives.append(document.createElement('i'));
      ui.lives.setAttribute('aria-label', lv + ' lives left');
      shownHud.v = lv;
    }
  }
  function renderChips() {
    const list = [];
    if (mode === 'play') for (const k in CHIPS) if (effects[k] > 0) list.push([k, effects[k]]);
    if (mode === 'play' && wobble > 0) list.push(['wobble', wobble]);
    const key = list.map(p => p[0] + Math.ceil(p[1])).join(',');
    if (ui.chips.dataset.k === key) return;
    ui.chips.dataset.k = key; ui.chips.innerHTML = '';
    list.forEach(([k, v]) => {
      const c = document.createElement('span'); c.className = 'chip';
      if (k === 'wobble') { c.style.background = '#c99a00'; c.textContent = 'WOBBLY THROWS ' + v; }
      else { c.style.background = CHIPS[k].color; c.textContent = CHIPS[k].label + ' ' + Math.ceil(v); }
      ui.chips.append(c);
    });
  }

  // ---------- sizing ----------
  function resize() {
    const r = stage.getBoundingClientRect();
    const sw = Math.max(200, r.width), sh = Math.max(300, r.height);
    H = Math.round(clamp(W * sh / sw, 660, 940));
    scale = Math.min(sw / W, sh / H);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    pxScale = canvas.width / W;
    fieldBottom = H - DECK;
    region.y1 = fieldBottom - 122;
    shooter.y = fieldBottom - 8;
    dial.y = fieldBottom + DECK / 2 + 2; swapB.y = dial.y + 4;
    sprites.clear();
    const oldL = L;
    if (curTrack) {
      buildPath(curTrack);
      if (oldL) { const k = L / oldL; chain.forEach(b => { b.s *= k; }); rbs.forEach(rb => { rb.s *= k; }); }
    }
    buildField();
    const off = Math.max(0, (sh - H * scale) / 2);
    document.documentElement.style.setProperty('--deck', (DECK * scale + off) + 'px');
  }

  // ---------- input ----------
  // Aiming is only on the dial: put a thumb on the ring and turn it. Tapping the field does not aim.
  const ptrs = new Map();
  const keys = { left: false, right: false };
  function toLogical(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; }
  stage.addEventListener('pointerdown', e => {
    audioInit();
    if (mode !== 'play' || paused) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    const [x, y] = toLogical(e);
    const dd = Math.hypot(x - dial.x, y - dial.y);
    if (Math.hypot(x - swapB.x, y - swapB.y) < swapB.r + 14) { swap(); ptrs.set(e.pointerId, { kind: 'swap' }); return; }
    if (dd < dial.hub + 3) { ptrs.set(e.pointerId, { kind: 'hub', ang: Math.atan2(y - dial.y, x - dial.x) }); hubHeld++; return; }
    if (dd < dial.r + 48 && y > fieldBottom - 24) { ptrs.set(e.pointerId, { kind: 'dial', ang: Math.atan2(y - dial.y, x - dial.x) }); dialHeld++; return; }
    hintT = 2.2;
  }, { passive: false });
  stage.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p || paused) return;
    e.preventDefault();
    const [x, y] = toLogical(e);
    const dd = Math.hypot(x - dial.x, y - dial.y);
    if (p.kind === 'hub') {
      if (dd <= dial.hub + 8) return;
      p.kind = 'dial'; p.ang = Math.atan2(y - dial.y, x - dial.x); hubHeld--; dialHeld++;
      return;
    }
    if (p.kind !== 'dial' || dd < 14) return;
    const a = Math.atan2(y - dial.y, x - dial.x);
    turn(wrapA(a - p.ang)); p.ang = a;
  }, { passive: false });
  function endPtr(e) {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId);
    if (p.kind === 'hub') { hubHeld = Math.max(0, hubHeld - 1); if (e.type === 'pointerup') fire(); }
    if (p.kind === 'dial') dialHeld = Math.max(0, dialHeld - 1);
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
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); swap(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault(); audioInit();
      if (mode === 'play' && !paused) fire();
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
  window.__conga = {
    get state() {
      return { mode, paused, score, lives, level, spawnLeft, chain: chain.length, shots: shots.length, aim, cur, nxt, hail, wobble, intro, L, H,
        effects: Object.assign({}, effects), ref: ref && { state: ref.state, call: ref.call.id, applied: ref.applied }, rbs: rbs.length, blitz: !!blitz, front: chain.length ? chain[chain.length - 1].s : 0 };
    },
    start: startGame, update, fire, swap, turn, render, botPlan, botAct,
    setAim(a) { aim = a; }, setLevel(n) { level = n; setupLevel(); },
    chain: () => chain, shots: () => shots, dial, swapB, region, fieldBottom: () => fieldBottom,
    spawnRef, call: id => { if (!ref) spawnRef(); ref.call = CALLS.find(c => c.id === id); ref.applied = true; applyCall(ref.call); },
    ref: () => ref, power: (type, b) => triggerPower(type, b || chain[chain.length - 1] || { x: W / 2, y: 200 }),
    hitRef: () => { if (!ref) return false; return hitRef({ x: ref.x, y: ref.y - 20 }); },
    setHand(c, n) { cur = c; nxt = n; }, lose: () => aggiesScore(), setSpawn(n) { spawnLeft = n; }
  };
})();
