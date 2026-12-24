/* The Christmas Photobooth: purikura-style photo booth */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));

let CW = 960, CH = 720;              // size of each photo (set by the chosen layout)
const SHOT_SECONDS = 3;              // self timer per photo

/* The date printed on frames is the day the photos were taken */
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
function dateBits() {
  const d = (typeof state !== 'undefined' && state.shotDate) || new Date(), p = n => String(n).padStart(2, '0');
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  return { y, yy: p(y % 100), m, mm: p(m), day, dd: p(day), month: MONTHS[m - 1], ymd: `${y}.${p(m)}.${p(day)}` };
}

/* Layout styles. Strips use 4:3 photos; lockscreens fit a 9:16 / 16:9 canvas */
const STYLES = {
  grid: { counts: [1, 2, 4, 6], def: 4 },
  vstrip: { counts: [2, 3, 4], def: 4 },
  hstrip: { counts: [2, 3, 4], def: 3 },
  phone: { counts: [1, 2], def: 2 },
  laptop: { counts: [1, 2, 3], def: 3 },
};
const PAD = 22; // white photo border
function layoutSpec(style, n, T = null, lock = null) {
  if (style === 'grid' || style === 'vstrip' || style === 'hstrip') {
    const cols = style === 'vstrip' ? 1 : style === 'hstrip' ? n : (n === 1 ? 1 : 2);
    const rows = Math.ceil(n / cols);
    const cw = 960, ch = 720, GAP = 46;
    const M = style === 'vstrip' ? 112 : 84;
    const topX = typeof T?.top === 'function' ? T.top(style, n) : (T?.top || 0);
    const TOP = (style === 'hstrip' ? 116 : 90) + topX, FOOT = (style === 'hstrip' ? 250 : 200) + (T?.foot || 0);
    const W = M * 2 + cols * (cw + PAD * 2) + (cols - 1) * GAP;
    const H = TOP + rows * (ch + PAD * 2) + (rows - 1) * GAP + FOOT;
    const cells = Array.from({ length: n }, (_, i) => ({
      x: M + (i % cols) * (cw + PAD * 2 + GAP), y: TOP + Math.floor(i / cols) * (ch + PAD * 2 + GAP),
    }));
    if (cols === 2 && n % 2) cells[n - 1].x = (W - cw - PAD * 2) / 2;   // odd count: centre the last photo
    return { W, H, cw, ch, cells, M, TOP, FOOT, footY: H - FOOT / 2 - 4, decoY: 70, film: style === 'grid' ? null : style };
  }
  const phone = style === 'phone';
  const W = phone ? 1440 : 2560, H = phone ? 2560 : 1440;
  // phone: keep the top ~30% clear for the lockscreen clock
  const R = phone ? { x: 90, y: 780, w: 1260, h: 1480 } : { x: 110, y: 110, w: 2340, h: 1080 };
  if (!phone && T?.mast) { R.y += 250; R.h -= 250; }   // room for a magazine masthead
  if (!phone && T?.modern && !T.mast) { R.h -= 120; }   // a little more footer room
  if (phone && T?.modern && !T.mast) { R.h -= 220; }
  const aspect = phone ? (n === 1 ? 3 / 4 : 16 / 9) : (n === 1 ? 16 / 9 : n === 2 ? 4 / 3 : 3 / 4);
  const cols = phone ? 1 : n, rows = phone ? n : 1, GAP = 50;
  const maxW = (R.w - (cols - 1) * GAP) / cols - PAD * 2, maxH = (R.h - (rows - 1) * GAP) / rows - PAD * 2;
  let cw = maxW, ch = cw / aspect;
  if (ch > maxH) { ch = maxH; cw = ch * aspect; }
  cw = Math.round(cw); ch = Math.round(ch);
  if (lock) { cw = lock.cw; ch = lock.ch; }   // photos already taken keep their size if one is deleted
  const bw = cols * (cw + PAD * 2) + (cols - 1) * GAP, bh = rows * (ch + PAD * 2) + (rows - 1) * GAP;
  const x0 = R.x + (R.w - bw) / 2, y0 = R.y + (R.h - bh) / 2;
  const cells = Array.from({ length: n }, (_, i) => ({
    x: x0 + (i % cols) * (cw + PAD * 2 + GAP), y: y0 + Math.floor(i / cols) * (ch + PAD * 2 + GAP),
  }));
  return { W, H, cw, ch, cells, M: R.x, footY: phone ? 2390 : 1320, decoY: phone ? R.y - 70 : 70, film: null };
}

const state = {
  style: 'grid',
  count: 4,
  music: true,
  theme: 'candy',
  beauty: true,
  muted: false,
  stream: null,
  photos: [],
  shooting: false,
  final: null,
};

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function show(id) { $$('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }

let toastTimer;
function toast(msg, ms = 3200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ============================================================
   Sound effects (Web Audio, no files)
   ============================================================ */
let actx;
function ac() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, type = 'sine', vol = 0.18, when = 0) {
  if (state.muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* audio is optional */ }
}
const decorating = () => document.getElementById('screen-decorate')?.classList.contains('active');
const inSetup = () => document.getElementById('screen-setup')?.classList.contains('active');
const editing = () => document.getElementById('screen-edit')?.classList.contains('active');
const musicScreen = () => decorating() || inSetup() || editing();
const sfx = {
  pop() { if (musicScreen()) return; tone(660, 0.12, 'triangle', 0.15); tone(990, 0.1, 'triangle', 0.1, 0.05); },
  tick() { if (musicScreen()) return; tone(1200, 0.05, 'triangle', 0.08); },
  beep() { tone(880, 0.16, 'square', 0.07); },
  chime() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, i * 0.08)); },
  jingle() {
    // first phrase of a classic public-domain carol
    const E = 659, G = 784, C = 523, D = 587;
    [[E, 0], [E, .18], [E, .36], [E, .66], [E, .84], [E, 1.02], [E, 1.32], [G, 1.5], [C, 1.68], [D, 1.92], [E, 2.1]]
      .forEach(([f, t]) => { tone(f, 0.28, 'triangle', 0.14, t); tone(f * 2, 0.2, 'sine', 0.04, t); });
  },
  shutter() {
    if (state.muted) return;
    try {
      const a = ac(), len = a.sampleRate * 0.12, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.5;
      s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
      tone(2400, 0.05, 'square', 0.05, 0.07);
    } catch (e) { }
  },
};

/* ============================================================
   Background music for decorating: upbeat rockabilly-style
   arrangements of public-domain carols (swing beat, sleigh bells,
   walking boogie bass, piano stabs, bright lead)
   ============================================================ */
const music = (() => {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = n.match(/^([A-G])(#|b)?(\d)$/); return (+m[3] + 1) * 12 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const parse = s => s.trim().split(/\s+/).map(t => { const [n, d] = t.split(':'); return { m: n === 'R' ? null : midi(n), d: +d }; });
  const chordOf = name => {
    const m = name.match(/^([A-G])(#|b)?(m)?(7)?$/);
    return { root: SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), third: m[3] ? 3 : 4, sev: !!m[4] };
  };

  const SONGS = [
    { // Jingle Bells (verse + chorus)
      bpm: 158, swing: 0.14, oct: 0,
      bars: 'C C C F F G G C C C C F F G G C  C C C C F C D7 G C C C C F C G C',
      mel: `G4:1 E5:1 D5:1 C5:1 G4:3 G4:0.5 G4:0.5 G4:1 E5:1 D5:1 C5:1 A4:4
            A4:1 F5:1 E5:1 D5:1 B4:4 G5:1 G5:1 F5:1 D5:1 E5:4
            G4:1 E5:1 D5:1 C5:1 G4:3 G4:0.5 G4:0.5 G4:1 E5:1 D5:1 C5:1 A4:4
            A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1 A5:1 G5:1 F5:1 D5:1 C5:2 G5:2
            E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4
            F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2
            E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:0.5 E5:4
            F5:1 F5:1 F5:1.5 F5:0.5 F5:1 E5:1 E5:1 E5:0.5 E5:0.5 G5:1 G5:1 F5:1 D5:1 C5:4`,
    },
    { // Deck the Halls
      bpm: 150, swing: 0.12, oct: 1,
      bars: 'C C G C C C G C G C D7 G C C F C',
      mel: `G4:1.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4:1 B3:1 C4:2
            G4:1.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 C4:1 B3:1 C4:2
            D4:1.5 E4:0.5 F4:1 D4:1 E4:1.5 F4:0.5 G4:1 D4:1 E4:0.5 F#4:0.5 G4:1 A4:0.5 B4:0.5 C5:1 B4:1 A4:1 G4:2
            G4:1.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5 E4:1 D4:1 C4:2`,
    },
    { // Good King Wenceslas
      bpm: 154, swing: 0.1, oct: 1,
      bars: 'G G D G G G D G G G D G G D G C G',
      mel: `G4:1 G4:1 G4:1 A4:1 G4:1 G4:1 D4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2
            G4:1 G4:1 G4:1 A4:1 G4:1 G4:1 D4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2
            D5:1 C5:1 B4:1 A4:1 B4:1 A4:1 G4:2 E4:1 D4:1 E4:1 F#4:1 G4:2 G4:2
            D4:1 D4:1 E4:1 F#4:1 G4:1 G4:1 A4:2 D5:1 C5:1 B4:1 A4:1 G4:2 C5:2 G4:4`,
    },
  ];

  // turn each song into a list of timed events (in beats)
  SONGS.forEach(song => {
    const ev = [], INTRO = 4;
    const sw = t => (Math.abs((t % 1) - 0.5) < 1e-6 ? t + song.swing : t);
    let t = INTRO;
    for (const n of parse(song.mel)) {
      if (n.m != null) ev.push({ t: sw(t), k: 'lead', m: n.m + 12 * song.oct, d: n.d });
      t += n.d;
    }
    const chords = song.bars.trim().split(/\s+/);
    const nb = chords.length + 1; // + intro bar
    for (let b = 0; b < nb; b++) {
      const c = chordOf(chords[Math.max(0, b - 1)]), bt = b * 4;
      const low = c.root >= 7 ? c.root - 12 : c.root;
      [0, c.third, 7, 9].forEach((iv, i) => ev.push({ t: bt + i, k: 'bass', m: 36 + low + iv }));
      if (b > 0) {
        const notes = [0, c.third, 7].concat(c.sev ? [10] : []).map(iv => 55 + low + iv);
        [1, 3].forEach(i => ev.push({ t: bt + i, k: 'chord', ms: notes }));
        ev.push({ t: sw(bt + 2.5), k: 'chord', ms: notes, soft: true });
      }
      [0, 2].forEach(i => ev.push({ t: bt + i, k: 'kick' }));
      [1, 3].forEach(i => ev.push({ t: bt + i, k: 'snare' }));
      for (let e = 0; e < 4; e += 0.5) ev.push({ t: sw(bt + e), k: 'bells', off: e % 1 !== 0 });
    }
    ev.sort((x, y) => x.t - y.t);
    song.ev = ev; song.len = Math.max(t, nb * 4) + 2;
  });

  let out, echo, noise, timer, playing = false, songI = 0, idx = 0, songT0 = 0;

  function env(g, t, peak, decay, a = 0.005, hold = false) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold && decay > 0.15) { // sustain like an organ/bass, then release
      g.gain.linearRampToValueAtTime(peak * 0.7, t + 0.06);
      g.gain.linearRampToValueAtTime(peak * 0.55, t + decay - 0.06);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }
  function osc(type, f, t, dur, peak, dest, decay, hold = false) {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; env(g, t, peak, decay ?? dur, 0.005, hold);
    o.connect(g).connect(dest); o.start(t); o.stop(t + (decay ?? dur) + 0.05);
  }
  function noiseHit(t, type, freq, peak, decay) {
    const a = ac(), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; env(g, t, peak, decay, 0.002);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + decay + 0.05);
  }
  function play(e, t, spb) {
    const a = ac();
    switch (e.k) {
      case 'lead': {
        const len = Math.max(0.18, e.d * spb * 0.9);
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(out); lp.connect(echo);
        osc('square', hz(e.m), t, len, 0.06, lp, len + 0.1, true);
        osc('triangle', hz(e.m), t, len, 0.15, lp, len + 0.12, true);
        osc('sine', hz(e.m + 12), t, 0.3, 0.07, out, 0.35); // glockenspiel sparkle
        break;
      }
      case 'bass': {
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(out);
        osc('triangle', hz(e.m), t, spb * 0.9, 0.42, lp, spb * 0.9, true);
        osc('square', hz(e.m), t, spb * 0.6, 0.06, lp, spb * 0.6, true);
        break;
      }
      case 'chord': {
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(out);
        e.ms.forEach(m => osc('triangle', hz(m), t, 0.22, e.soft ? 0.035 : 0.06, lp));
        break;
      }
      case 'kick': {
        const o = a.createOscillator(), g = a.createGain();
        o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        env(g, t, 0.45, 0.22, 0.002); o.connect(g).connect(out); o.start(t); o.stop(t + 0.25);
        break;
      }
      case 'snare':
        noiseHit(t, 'bandpass', 1900, 0.32, 0.14);
        osc('triangle', 185, t, 0.07, 0.12, out);
        break;
      case 'bells': // sleigh bells
        noiseHit(t, 'highpass', 7000, e.off ? 0.06 : 0.09, 0.07);
        break;
    }
  }
  function schedule() {
    const a = ac();
    for (;;) {
      const song = SONGS[songI], spb = 60 / song.bpm;
      if (idx >= song.ev.length) {
        if (a.currentTime + 0.5 < songT0 + song.len * spb) return;
        songT0 += song.len * spb; songI = (songI + 1) % SONGS.length; idx = 0; continue;
      }
      const e = song.ev[idx], t = songT0 + e.t * spb;
      if (t > a.currentTime + 0.5) return;
      if (t >= a.currentTime - 0.05) play(e, t, spb);
      idx++;
    }
  }
  function setup() {
    const a = ac();
    out = a.createGain(); out.gain.value = 0; out.connect(a.destination);
    echo = a.createDelay(); echo.delayTime.value = 0.21;
    const fb = a.createGain(), wet = a.createGain(); fb.gain.value = 0.22; wet.gain.value = 0.25;
    echo.connect(fb).connect(echo); echo.connect(wet).connect(out);
    noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return {
    start() {
      if (playing || state.muted || !state.music) return;
      const a = ac(); if (!out) setup();
      out.gain.cancelScheduledValues(a.currentTime);
      out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0.5, a.currentTime + 1);
      playing = true; idx = 0; songT0 = a.currentTime + 0.3; schedule(); timer = setInterval(schedule, 100);
    },
    stop() {
      if (!playing) return;
      playing = false; clearInterval(timer);
      songI = (songI + 1) % SONGS.length; // next time, start on a different song
      const a = ac();
      out.gain.cancelScheduledValues(a.currentTime);
      out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0, a.currentTime + 0.8);
    },
  };
})();

/* ============================================================
   Falling snow + confetti
   ============================================================ */
(function snow() {
  const c = $('#snow'), ctx = c.getContext('2d');
  const flakes = [];
  const make = init => ({
    x: Math.random(), y: init ? Math.random() : -0.05,
    r: 2 + Math.random() * 4, v: 0.0007 + Math.random() * 0.0012,
    d: Math.random() * 6.28, star: Math.random() < 0.18,
  });
  function resize() { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; }
  resize(); addEventListener('resize', resize);
  for (let i = 0; i < 80; i++) flakes.push(make(true));
  (function tick() {
    const W = c.width, H = c.height, k = devicePixelRatio;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.v; f.d += 0.012;
      if (f.y > 1.05) Object.assign(f, make(false));
      const x = (f.x + Math.sin(f.d) * 0.012) * W, y = f.y * H, r = f.r * k;
      if (f.star) {
        ctx.strokeStyle = 'rgba(150,200,235,.85)'; ctx.lineWidth = 1.6 * k; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let a = 0; a < 3; a++) {
          const ang = f.d * 0.5 + a * Math.PI / 3;
          ctx.moveTo(x - Math.cos(ang) * r * 1.6, y - Math.sin(ang) * r * 1.6);
          ctx.lineTo(x + Math.cos(ang) * r * 1.6, y + Math.sin(ang) * r * 1.6);
        }
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,160,190,.55)'; ctx.lineWidth = 1 * k; ctx.stroke();
      }
    }
    requestAnimationFrame(tick);
  })();
})();

const confetti = (function () {
  const c = $('#confetti'), ctx = c.getContext('2d');
  let parts = [], running = false;
  const colors = ['#e8394d', '#ff5fa2', '#3ddc97', '#ffcf4a', '#4fc3f7', '#fff'];
  function burst() {
    c.width = innerWidth; c.height = innerHeight;
    for (let i = 0; i < 160; i++) {
      parts.push({
        x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35,
        vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4,
        r: 5 + Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        c: colors[(Math.random() * colors.length) | 0], heart: Math.random() < 0.3, life: 0,
      });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    parts = parts.filter(p => p.y < c.height + 30 && p.life < 400);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      if (p.heart) { ctx.font = `${p.r * 3}px sans-serif`; ctx.fillText('♥', -p.r, p.r); }
      else ctx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2);
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, c.width, c.height); }
  }
  return { burst };
})();

/* ============================================================
   Top controls
   ============================================================ */
$('#btn-mute').onclick = () => {
  state.muted = !state.muted;
  $('#btn-mute').textContent = state.muted ? '🔇' : '🔊';
  if (state.muted) music.stop(); else if (musicScreen()) music.start();
};
$('#btn-fs').onclick = () => {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('Fullscreen not available here'));
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else toast('Tip: on iPad, tap Share → Add to Home Screen for full screen');
};

/* ============================================================
   1. Title screen
   ============================================================ */
$('#mascot').innerHTML = `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">${MASCOT_SVG}</svg>`;

/* Two chibi Santarinas holding hands, frolicking across the title screen.
   Left: auburn shoulder-length hair with a side part. Right: long dark-brown hair with wispy bangs. */
function chibiGirl(o) {
  const skin = '#f7d5c0', red = '#d92a3c', redDk = '#a81d2c', fur = '#ffffff', furSh = '#f1e6e8';
  const fluff = (x0, x1, y, r) => { let s = ''; for (let x = x0; x <= x1; x += r * 1.5) s += `<circle cx="${x}" cy="${y}" r="${r}"/>`; return `<g fill="${fur}">${s}</g>`; };
  const backHair = o.long
    ? `<path d="M22 58 C16 92 18 118 24 132 C34 140 44 134 50 130 L70 130 C76 134 86 140 96 132 C102 118 104 92 98 58 Z" fill="${o.hair}"/>`
    : `<path d="M22 58 C18 84 20 104 26 114 C36 120 46 116 50 112 L70 112 C74 116 84 120 94 114 C100 104 102 84 98 58 Z" fill="${o.hair}"/>`;
  const legs = `
    <g class="leg leg-a"><rect x="46" y="144" width="9" height="15" rx="4" fill="${skin}"/>
      <path d="M43 156 h14 v10 q0 4 -4 4 h-14 q-3 0 -3 -3 q0 -4 7 -5 z" fill="${redDk}"/>${fluff(44, 56, 156, 3.2)}</g>
    <g class="leg leg-b"><rect x="65" y="144" width="9" height="15" rx="4" fill="${skin}"/>
      <path d="M63 156 h14 v10 q0 4 -4 4 h-14 q-3 0 -3 -3 q0 -4 7 -5 z" fill="${redDk}"/>${fluff(64, 76, 156, 3.2)}</g>`;
  const dress = `
    <path d="M42 96 L78 96 L94 146 L26 146 Z" fill="${red}"/>
    <path d="M60 96 L78 96 L94 146 L70 146 Z" fill="${redDk}" opacity=".25"/>
    ${fluff(27, 93, 146, 4.6)}
    <rect x="38" y="116" width="44" height="6" rx="2" fill="#2a1a1a"/><rect x="56" y="115" width="8" height="8" rx="1.5" fill="none" stroke="#f3c64b" stroke-width="2"/>
    ${o.sleeves ? '' : fluff(41, 79, 97, 4)}`;
  // outer arm waves, inner arm reaches to hold hands
  const armSkin = (d) => `<path d="${d}" stroke="${skin}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
  const armSleeve = (d) => `<path d="${d}" stroke="${red}" stroke-width="11" stroke-linecap="round" fill="none"/>`;
  const outer = o.side === 'left'
    ? (o.sleeves ? armSleeve('M44 102 Q32 110 24 124') + `<circle cx="23" cy="126" r="6" fill="${fur}"/><circle cx="21" cy="131" r="5" fill="${skin}"/>` : armSkin('M44 102 Q32 112 22 126') + `<circle cx="21" cy="128" r="5" fill="${skin}"/>`)
    : (o.sleeves ? armSleeve('M76 102 Q88 110 96 124') + `<circle cx="97" cy="126" r="6" fill="${fur}"/><circle cx="99" cy="131" r="5" fill="${skin}"/>` : armSkin('M76 102 Q88 112 98 126') + `<circle cx="99" cy="128" r="5" fill="${skin}"/>`);
  const inner = o.side === 'left'
    ? (o.sleeves ? armSleeve('M76 102 Q96 114 106 120') : armSkin('M76 102 Q96 116 110 121')) + `<circle cx="112" cy="122" r="5.5" fill="${skin}"/>`
    : (o.sleeves ? armSleeve('M44 102 Q24 114 14 120') + `<circle cx="13" cy="120" r="6" fill="${fur}"/>` : armSkin('M44 102 Q24 116 10 121')) + `<circle cx="8" cy="122" r="5.5" fill="${skin}"/>`;
  // kawaii expressions, inspired by Japanese kaomoji; one is shown at a time
  const E = '#2b1712', M = '#c2384c';
  const sparkle = (x) => `<ellipse cx="${x}" cy="66" rx="4.6" ry="6" fill="${E}"/><circle cx="${x + 1.6}" cy="63.6" r="1.9" fill="#fff"/><circle cx="${x - 1.2}" cy="68.6" r=".9" fill="#fff"/>`;
  const smileEye = (x) => `<path d="M${x - 5} 67 Q${x} 60 ${x + 5} 67" stroke="${E}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const lineEye = (x) => `<path d="M${x - 5} 66 Q${x} 68 ${x + 5} 66" stroke="${E}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const heartEye = (x) => `<path d="M${x} 70.5 c-1 -1 -6 -3.6 -6 -7.2 c0 -2.2 1.8 -3.6 3.4 -3.6 c1.3 0 2.2 .8 2.6 1.7 c.4 -.9 1.3 -1.7 2.6 -1.7 c1.6 0 3.4 1.4 3.4 3.6 c0 3.6 -5 6.2 -6 7.2z" fill="#ff4f8b"/><circle cx="${x - 2.4}" cy="63.4" r="1" fill="#fff"/>`;
  const starEye = (x) => `<path d="M${x} 59.5 l1.9 4.1 4.4 .5 -3.3 3 .9 4.4 -3.9 -2.2 -3.9 2.2 .9 -4.4 -3.3 -3 4.4 -.5z" fill="#f3b92b" stroke="#d48f0c" stroke-width=".6"/>`;
  const roundEye = (x) => `<circle cx="${x}" cy="66" r="4.2" fill="#fff" stroke="${E}" stroke-width="2"/><circle cx="${x}" cy="66.5" r="2" fill="${E}"/>`;
  const L = 46, R = 74;
  const mouths = {
    grin: `<path d="M53 76 Q60 86 67 76 Z" fill="${M}"/><path d="M55 77 Q60 79.5 65 77 L64.5 78.5 Q60 80 55.5 78.5 Z" fill="#fff"/>`,
    omega: `<path d="M53.5 76 Q56.75 80.5 60 76 Q63.25 80.5 66.5 76" stroke="${M}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    open: `<path d="M54 76 Q60 87 66 76 Z" fill="${M}"/><ellipse cx="60" cy="81" rx="3.2" ry="2" fill="#ff8fa3"/>`,
    tongue: `<path d="M54 76 Q60 81 66 76" stroke="${M}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M58.5 78 Q58.5 83.5 61.5 83.5 Q64 83.5 63.5 78 Z" fill="#ff6f8a"/>`,
    oh: `<ellipse cx="60" cy="79" rx="3" ry="3.8" fill="${M}"/>`,
    cat: `<path d="M53 76.5 Q56.5 80 60 76.5 Q63.5 80 67 76.5" stroke="${M}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    small: `<path d="M56 77 Q60 80.5 64 77" stroke="${M}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  };
  const EXPR = [
    sparkle(L) + sparkle(R) + mouths.grin,                                   // (◕‿◕)
    smileEye(L) + smileEye(R) + mouths.omega,                                // (^ω^)
    `<path d="M${L - 5} 62 L${L + 4} 66 L${L - 5} 70 M${R + 5} 62 L${R - 4} 66 L${R + 5} 70" stroke="${E}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + mouths.open, // (>ω<)
    sparkle(L) + smileEye(R) + mouths.tongue,                                // (^_~) wink
    heartEye(L) + heartEye(R) + mouths.cat,                                  // (♡ω♡)
    starEye(L) + starEye(R) + mouths.open,                                   // (☆▽☆)
    roundEye(L) + roundEye(R) + mouths.oh,                                   // (⊙o⊙)
    lineEye(L) + lineEye(R) + mouths.small + `<text x="82" y="58" font-size="9" fill="#7aa7ff" font-family="sans-serif">♪</text>`, // (￣▽￣)♪
  ];
  const face = `
    <ellipse cx="60" cy="62" rx="37" ry="34" fill="${skin}"/>
    <g fill="#ff8fa3" opacity=".55"><ellipse cx="37" cy="76" rx="6" ry="3.6"/><ellipse cx="83" cy="76" rx="6" ry="3.6"/></g>
    ${EXPR.map((e, i) => `<g class="expr" data-i="${i}"${i ? ' style="display:none"' : ''}>${e}</g>`).join('')}`;
  // hair: one solid piece from crown to cheeks, so nothing shows through
  const front = o.long
    ? `<path d="M22 92 C15 52 30 23 60 23 C90 23 105 52 98 92 L90 92 C90 72 89 60 87 51 Q81 56 75 51 Q68 57 60 51 Q52 57 45 51 Q39 56 33 51 C31 60 30 72 30 92 Z" fill="${o.hair}"/>
       <path d="M40 31 Q55 25 72 28" stroke="${o.hi}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/>`
    : `<path d="M22 84 C16 52 30 23 60 23 C90 23 104 52 98 84 L91 84 C91 68 90 57 86 49 C77 46 67 40 58 34 C52 41 42 46 34 51 C31 60 29 72 29 84 Z" fill="${o.hair}"/>
       <path d="M44 30 Q58 27 74 32" stroke="${o.hi}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/>`;
  const hat = `<g class="hat">
    <path d="M27 20 C30 -4 66 -12 86 0 C98 7 104 18 107 31 C101 24 96 21 91 21 Z" fill="${red}"/>
    <path d="M27 20 C36 6 54 0 70 2 C60 8 50 14 46 20 Z" fill="${redDk}" opacity=".3"/>
    <rect x="21" y="15" width="78" height="13" rx="6.5" fill="${fur}"/>
    <rect x="21" y="22" width="78" height="6" rx="3" fill="${furSh}"/>
    <circle cx="108" cy="33" r="7.5" fill="${fur}"/><circle cx="110" cy="31" r="2.6" fill="#fff"/></g>`;
  return `<g class="girl" transform="translate(${o.x} 0)">${backHair}${legs}${dress}${face}${front}${outer}${inner}${hat}</g>`;
}
const CHIBI_SVG = `<svg viewBox="-6 -4 236 180" xmlns="http://www.w3.org/2000/svg">
  ${chibiGirl({ x: 0, side: 'left', hair: '#9a3e2b', hi: '#c0614a', long: false, sleeves: false })}
  ${chibiGirl({ x: 104, side: 'right', hair: '#3e221c', hi: '#7a3a30', long: true, sleeves: true })}
  <path d="M110 100 c-3 -4 -9 -2 -7 3 c1 3 7 6 7 6 c0 0 6 -3 7 -6 c2 -5 -4 -7 -7 -3z" fill="#ff5fa2" class="hand-heart"/>
</svg>`;
$('#frolic').innerHTML = CHIBI_SVG;

/* Frolic: dash to random spots around the title screen, behind the words, and
   change kawaii faces every 3 seconds. */
(function frolic() {
  const el = $('#frolic'), girls = [...el.querySelectorAll('.girl')];
  const nE = girls[0].querySelectorAll('.expr').length;
  const setFace = (g, i) => g.querySelectorAll('.expr').forEach(e => { e.style.display = +e.dataset.i === i ? '' : 'none'; });
  let faces = [0, 0];
  setInterval(() => {
    const together = Math.random() < 0.3, a = Math.floor(Math.random() * nE);
    faces = [a, together ? a : (a + 1 + Math.floor(Math.random() * (nE - 1))) % nE];
    girls.forEach((g, k) => setFace(g, faces[k]));
  }, 3000);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const W = () => el.offsetWidth, H = () => el.offsetHeight;
  let x = 40, y = innerHeight - 200, tx = x, ty = y, last = performance.now(), dir = 1, pause = 0;
  const pick = () => {
    tx = Math.random() * Math.max(1, innerWidth - W());
    ty = 50 + Math.random() * Math.max(1, innerHeight - H() - 60);
  };
  pick();
  (function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if ($('#screen-title').classList.contains('active')) {
      if (pause > 0) pause -= dt;
      else {
        const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy), v = 340 * dt;
        if (d < v) { x = tx; y = ty; pick(); if (Math.random() < 0.25) pause = 0.4 + Math.random() * 0.6; }
        else { x += dx / d * v; y += dy / d * v; if (Math.abs(dx) > 4) dir = dx < 0 ? -1 : 1; }
      }
      el.style.transform = `translate(${x}px, ${y}px) scaleX(${dir})`;
    }
    requestAnimationFrame(step);
  })(last);
})();
(function buildLogo() {
  const text = 'The Christmas|Photobooth ☆';
  const colors = ['#e8394d', '#ff5fa2', '#1f9d55', '#f0a818', '#e8394d', '#3ddc97'];
  $('#logo').innerHTML = [...text].map((ch, i) => ch === '|' ? '<br>' : ch === ' '
    ? '<span class="sp"></span>'
    : `<span class="ch" style="color:${ch === '☆' ? '#ffcf4a' : colors[i % colors.length]};animation-delay:${0.5 + i * 0.08}s,${1.6 + i * 0.12}s">${ch}</span>`
  ).join('');
})();

$('#btn-start').onclick = () => { ac(); sfx.jingle(); show('screen-setup'); startSetupTimer(); setTimeout(() => music.start(), 600); };

/* Setup timer: 60s to choose, +15s per tap, then straight to the camera */
const SETUP_SECONDS = 60;
let setupTimer = null, setupLeft = 0;
function renderSetupTimer() {
  $('#setup-secs').textContent = setupLeft;
  $('#setup-timer').classList.toggle('low', setupLeft <= 10);
  $('#setup-timer').style.setProperty('--p', Math.min(1, setupLeft / SETUP_SECONDS));
}
function stopSetupTimer() { clearInterval(setupTimer); setupTimer = null; }
function startSetupTimer() {
  stopSetupTimer(); setupLeft = SETUP_SECONDS; renderSetupTimer();
  setupTimer = setInterval(() => {
    setupLeft--; renderSetupTimer();
    if (setupLeft <= 0) { stopSetupTimer(); toast("Time's up! Let's shoot 📸"); goShoot(); }
  }, 1000);
}
function goShoot() { stopSetupTimer(); music.stop(); enterShoot(); }
$('#btn-more-time').onclick = () => { setupLeft += 15; renderSetupTimer(); toast('+15 seconds ⏱'); };

/* ============================================================
   2. Setup screen
   ============================================================ */
function drawMini(canvas, style, n) {
  const s = layoutSpec(style, n), ctx = canvas.getContext('2d');
  const k = Math.min((canvas.width - 8) / s.W, (canvas.height - 8) / s.H);
  const w = s.W * k, h = s.H * k, x = (canvas.width - w) / 2, y = (canvas.height - h) / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff0f4'; ctx.strokeStyle = '#ffb3c7'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 5); ctx.fill(); ctx.stroke();
  if (style === 'phone' || style === 'laptop') {
    ctx.fillStyle = '#ff8fb1'; ctx.font = `bold ${Math.round(h * 0.13)}px Fredoka, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('12:00', x + w / 2, style === 'phone' ? y + h * 0.17 : y + h * 0.12);
  }
  s.cells.forEach(c => {
    const g = ctx.createLinearGradient(0, y + c.y * k, 0, y + (c.y + s.ch) * k);
    g.addColorStop(0, '#ffb3c7'); g.addColorStop(1, '#ff7fa8');
    ctx.fillStyle = g;
    roundRect(ctx, x + (c.x + PAD) * k, y + (c.y + PAD) * k, s.cw * k, s.ch * k, 2); ctx.fill();
  });
}
function renderSetup() {
  $$('#layout-options .lay-card').forEach(b => {
    const st = b.dataset.style, on = st === state.style;
    b.classList.toggle('selected', on);
    drawMini($('canvas', b), st, on ? state.count : STYLES[st].def);
  });
  $('#count-chips').innerHTML = STYLES[state.style].counts.map(n =>
    `<button data-n="${n}" class="${n === state.count ? 'active' : ''}">${n}</button>`).join('');
  $$('#count-chips button').forEach(b => b.onclick = () => { state.count = +b.dataset.n; sfx.pop(); renderSetup(); });
}
$$('#layout-options .lay-card').forEach(b => b.onclick = () => {
  state.style = b.dataset.style;
  if (!STYLES[state.style].counts.includes(state.count)) state.count = STYLES[state.style].def;
  sfx.pop(); renderSetup();
});
renderSetup();
$$('#theme-options .theme-card').forEach(b => b.onclick = () => {
  $$('#theme-options .theme-card').forEach(x => x.classList.toggle('selected', x === b));
  state.theme = b.dataset.theme; sfx.pop();
});
function setBeauty(on) {
  state.beauty = on;
  $('#beauty-setup').checked = on; $('#beauty-shoot').checked = on;
  $('#cam-frame').classList.toggle('beauty', on);
}
$('#beauty-setup').onchange = e => { setBeauty(e.target.checked); sfx.pop(); };
$('#beauty-shoot').onchange = e => { setBeauty(e.target.checked); sfx.pop(); };
$('#btn-setup-back').onclick = () => { stopSetupTimer(); music.stop(); show('screen-title'); };
$('#btn-setup-next').onclick = () => goShoot();

/* ============================================================
   3. Shoot screen
   ============================================================ */
const cam = $('#cam'), camSoft = $('#cam-soft');

async function startCam() {
  $('#cam-error').classList.add('hidden');
  $('#btn-shoot').disabled = true;
  if (!navigator.mediaDevices?.getUserMedia) {
    camError('This page needs to be opened from its https:// web address (like GitHub Pages) so the camera can turn on.');
    return;
  }
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' }, audio: false,
    });
    state.stream = s;
    cam.srcObject = s; camSoft.srcObject = s;
    await cam.play().catch(() => { });
    camSoft.play().catch(() => { });
    $('#btn-shoot').disabled = false;
  } catch (e) {
    camError(e.name === 'NotAllowedError'
      ? 'Camera permission was blocked. Click the camera icon in the address bar, choose "Allow", then try again.'
      : 'We couldn\'t find a camera. Close other apps using it (Zoom, FaceTime…) and try again.');
  }
}
function camError(msg) { $('#cam-error-text').textContent = msg; $('#cam-error').classList.remove('hidden'); }
function stopCam() {
  state.stream?.getTracks().forEach(t => t.stop());
  state.stream = null; cam.srcObject = null; camSoft.srcObject = null;
}
$('#btn-cam-retry').onclick = startCam;

function enterShoot() {
  state.photos = [];
  state.shotDate = null;
  const spec = layoutSpec(state.style, state.count, THEMES[state.theme]);
  CW = spec.cw; CH = spec.ch;
  $('.cam-inner').style.setProperty('--ar', CW / CH);
  $('#tray').style.setProperty('--ar', CW / CH);
  const frame = $('#cam-frame');
  frame.className = 'cam-frame theme-' + state.theme + (state.beauty ? ' beauty' : '');
  const tray = $('#tray');
  tray.className = 'tray' + (state.count === 1 ? ' one' : '');
  tray.innerHTML = Array.from({ length: state.count }, (_, i) => `<div class="slot">${i + 1}</div>`).join('');
  $('#shot-badge').textContent = `Shot 1 / ${state.count}`;
  $('#btn-shoot').innerHTML = '📸 Start!<small>or press SPACE</small>';
  show('screen-shoot');
  startCam();
}

function camMsg(text) {
  const m = $('#cam-msg');
  if (!text) { m.classList.remove('show'); return; }
  m.textContent = text; m.classList.add('show');
}
function showCount(v, isWord) {
  const c = $('#countdown');
  c.textContent = v; c.className = 'countdown' + (isWord ? ' word' : '');
  void c.offsetWidth; c.classList.add('go');
}


/* Beauty mode: soft-focus skin smoothing + brightening + dreamy white edges */
function beautify(c) {
  const ctx = c.getContext('2d'), w = c.width, h = c.height;
  const soft = mk(w, h), sctx = soft.getContext('2d');
  sctx.filter = 'blur(7px)';
  if (sctx.filter === 'blur(7px)') {
    sctx.drawImage(c, 0, 0);
  } else { // fallback blur: downscale then upscale
    const tiny = mk(w / 8, h / 8);
    tiny.getContext('2d').drawImage(c, 0, 0, w / 8, h / 8);
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(tiny, 0, 0, w, h);
  }
  ctx.save();
  ctx.globalAlpha = 0.38; ctx.drawImage(soft, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255,225,232,0.13)'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.62);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,244,248,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

async function runShoot() {
  if (state.shooting || !state.stream) return;
  state.shooting = true;
  const btn = $('#btn-shoot');
  btn.disabled = true; btn.innerHTML = '📸 Smile!<small>shooting…</small>';
  for (let i = 0; i < state.count; i++) {
    $('#shot-badge').textContent = `Shot ${i + 1} / ${state.count}`;
    if (i > 0) { camMsg('Next pose! ☆ 次のポーズ'); sfx.pop(); await sleep(1800); }
    camMsg('');
    for (let n = SHOT_SECONDS; n >= 1; n--) { showCount(n); sfx.beep(); await sleep(1000); }
    showCount('チーズ!', true);
    sfx.shutter();
    const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    const ph = newPhoto(captureRaw()), shot = ph.base;
    if (!state.shotDate) state.shotDate = new Date();
    state.photos.push(ph);
    const slot = $$('#tray .slot')[i];
    slot.classList.add('filled');
    slot.innerHTML = `<img src="${shot.toDataURL('image/jpeg', 0.6)}" alt="">`;
    await sleep(900);
  }
  stopCam();
  camMsg('Yay! Let\'s edit ♡');
  sfx.chime();
  await sleep(1700);
  camMsg('');
  state.shooting = false;
  enterEdit();
}
$('#btn-shoot').onclick = runShoot;

/* ============================================================
   4. Decorate (rakugaki) screen
   ============================================================ */
const editor = $('#editor'), ectx = editor.getContext('2d');
const tmp = mk(CW, CH), tctx = tmp.getContext('2d');
const measure = mk(10, 10).getContext('2d');

const PEN_SIZES = [6, 12, 20, 32];

const ed = {
  idx: 0,
  tool: 'pen',
  pen: { mode: 'normal', color: '#ff5fa2', size: 12 },
  textColor: '#e8394d',
  font: 'pop',
  drawing: null,
  drag: null,
  selected: null,
  dirty: true,
  finishing: false,
};
const cur = () => state.photos[ed.idx];

/* ---- build tool UI ---- */
makeWheel($('#pen-colors'), { get: () => ed.pen.color, set: c => {
  ed.pen.color = c;
  if (ed.pen.mode === 'eraser' || ed.pen.mode === 'rainbow') setPenMode('normal');
} });
const setTextColor = c => { ed.textColor = c; restyleSelected({ color: c }); makeWheel.all.forEach(w => w.sync()); };
makeWheel($('#text-colors'), { get: () => ed.textColor, set: setTextColor });
function restyleSelected(p) {
  const it = ed.selected;
  if (!it || it.kind !== 'text' || !cur()?.items.includes(it)) return;
  Object.assign(it, p); markDirty(); updateThumb(ed.idx);
}

$('#pen-sizes').innerHTML = PEN_SIZES.map(s => `<button data-s="${s}"><i style="width:${Math.max(6, s * 0.9)}px;height:${Math.max(6, s * 0.9)}px"></i></button>`).join('');
function syncSizes() { $$('#pen-sizes button').forEach(b => b.classList.toggle('active', +b.dataset.s === ed.pen.size)); }
$$('#pen-sizes button').forEach(b => b.onclick = () => { ed.pen.size = +b.dataset.s; syncSizes(); sfx.tick(); });
syncSizes();

function setPenMode(m) {
  ed.pen.mode = m;
  $$('#pen-modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
}
$$('#pen-modes button').forEach(b => b.onclick = () => { setPenMode(b.dataset.mode); sfx.tick(); });

const HINTS = {
  pen: 'Draw on your photo! ✏️  (Ctrl/⌘+Z to undo)',
  stamp: 'Tap a stamp to add it · drag to move · pinch or pull ↻ to resize & spin · ⧉ copies · × removes',
  text: 'Type a message and press "Add text" · then drag it where you like',
  magic: 'Describe the look you want and I\'ll decorate for you ✨  Everything stays movable.',
};
function setTool(t) {
  ed.tool = t;
  $$('#screen-decorate .tool-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  $$('#screen-decorate .tab-body').forEach(b => b.classList.toggle('active', b.id === 'tab-' + t));
  editor.classList.toggle('move', t !== 'pen');
  if (t === 'pen') ed.selected = null;
  $('#deco-hint').textContent = HINTS[t];
  markDirty();
}
$$('#screen-decorate .tool-tabs button').forEach(b => b.onclick = () => { setTool(b.dataset.tab); sfx.tick(); });

function buildStamps(sub) {
  ed.sub = sub;
  $$('.sub-tabs button').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));
  const g = $('#stamp-grid');
  const words = ['greet', 'family', 'pop'].includes(sub);
  g.className = 'stamp-grid' + (words ? ' words' : '');
  $('#words-fonts').classList.toggle('hidden', !words);
  if (sub === 'kawaii' || sub === 'festive' || sub === 'vintage') {
    g.innerHTML = STICKER_DEFS.filter(d => d.cat === sub).map(d => `<button data-id="${d.id}"><img src="${STICKERS[d.id].url}" alt="${d.id}"></button>`).join('');
    $$('button', g).forEach(b => b.onclick = () => addItem({ kind: 'img', id: b.dataset.id }));
  } else {
    const f = FONTS.find(x => x.id === ed.font);
    const css = `font-family:${f.family.replace(/"/g, "'")}, 'Mochiy Pop One';${f.style.includes('italic') ? 'font-style:italic;' : ''}${f.id === 'script' ? 'font-size:22px;' : ''}`;
    g.innerHTML = WORD_STAMPS.map((w, i) => w.cat === sub ? `<button data-i="${i}" style="color:${w.color};${css}">${w.text.replace(/\n/g, '<br>')}</button>` : '').join('');
    $$('button', g).forEach(b => b.onclick = () => {
      const w = WORD_STAMPS[+b.dataset.i];
      addItem({ kind: 'text', text: w.text, color: w.color, size: 72, font: ed.font });
    });
  }
}
$$('.sub-tabs button').forEach(b => b.onclick = () => { buildStamps(b.dataset.sub); sfx.tick(); });

$('#btn-add-text').onclick = () => {
  const t = $('#text-input').value.trim();
  if (!t) { $('#text-input').focus(); toast('Type a message first ♡'); return; }
  addItem({ kind: 'text', text: t, color: ed.textColor, size: 80, font: ed.font });
  $('#text-input').value = '';
};
$('#text-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btn-add-text').click(); });

/* ---- items (stickers / emoji / text) ---- */
const FONTS = [
  { id: 'pop', label: 'Bubble', family: '"Mochiy Pop One"', style: '', scale: 1, outline: 1 },
  { id: 'gal', label: 'Gal ♡', family: '"Hachi Maru Pop"', style: '', scale: 1.05, outline: 1 },
  { id: 'serif', label: 'Serif', family: '"Playfair Display"', style: 'italic 700', scale: 1.1, outline: 0.8 },
  { id: 'script', label: 'Script', family: '"Great Vibes"', style: '', scale: 1.45, outline: 0.55 },
  { id: 'festive', label: 'Festive', family: '"Mountains of Christmas"', style: '700', scale: 1.2, outline: 0.8 },
];
const fontOf = it => FONTS.find(f => f.id === it.font) || FONTS[0];
const textFont = it => { const f = fontOf(it); return `${f.style} ${Math.round(it.size * f.scale)}px ${f.family}, "Mochiy Pop One", "Fredoka", sans-serif`; };
FONTS.forEach(f => document.fonts?.load(`${f.style} 60px ${f.family}`).then(() => markDirty()).catch(() => { }));
function buildFontPickers() {
  $$('.font-picker').forEach(el => {
    el.innerHTML = FONTS.map(f => `<button data-f="${f.id}" class="${f.id === ed.font ? 'active' : ''}" style="font-family:${f.family.replace(/"/g, "'")};${f.style.includes('italic') ? 'font-style:italic;' : ''}${f.style.match(/\d00/) ? 'font-weight:' + f.style.match(/\d00/)[0] + ';' : ''}"><span>Aa</span><small>${f.label}</small></button>`).join('');
    $$('button', el).forEach(b => b.onclick = () => {
      ed.font = b.dataset.f;
      restyleSelected({ font: ed.font });
      buildFontPickers();
      if ($('#stamp-grid').classList.contains('words')) buildStamps(ed.sub);
    });
  });
}
const textLines = it => String(it.text).split('\n');
function itemSize(it) {
  if (it.kind === 'img') { const d = STICKERS[it.id]; return { w: d.w, h: d.h }; }
  if (it.kind === 'emoji') return { w: 150, h: 150 };
  measure.font = textFont(it);
  const fs = it.size * fontOf(it).scale, ls = textLines(it);
  return { w: Math.max(...ls.map(l => measure.measureText(l).width)) + fs * 0.4, h: fs * (1.45 + (ls.length - 1) * 1.12) };
}
function addItem(it) {
  const ph = cur();
  const sz = itemSize(it);
  Object.assign(it, {
    x: CW / 2 + (Math.random() - 0.5) * 120, y: CH / 2 + (Math.random() - 0.5) * 100,
    s: it.kind === 'img' ? 220 / Math.max(sz.w, sz.h) : 1,
    r: (Math.random() - 0.5) * 0.3,
  });
  if (it.kind === 'text') it.s = Math.min(1, (CW * 0.8) / sz.w);
  ph.items.push(it);
  ph.history.push({ t: 'item', item: it });
  ed.selected = it; ed.picked = false;
  if (ed.tool === 'pen') setTool('stamp');
  sfx.pop(); markDirty(); updateThumb(ed.idx);
}
function drawItem(ctx, it) {
  ctx.save();
  ctx.translate(it.x, it.y); ctx.rotate(it.r); ctx.scale(it.s, it.s);
  if (it.kind === 'img') {
    const d = STICKERS[it.id];
    ctx.drawImage(d.img, -d.w / 2, -d.h / 2, d.w, d.h);
  } else if (it.kind === 'emoji') {
    ctx.font = '130px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(it.ch, 0, 8);
  } else {
    ctx.font = textFont(it); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const f = fontOf(it), fs = it.size * f.scale, ls = textLines(it), lh = fs * 1.12, y0 = -(ls.length - 1) * lh / 2;
    const each = fn => ls.forEach((l, k) => fn(l, y0 + k * lh));
    ctx.lineWidth = fs * 0.34 * f.outline; ctx.strokeStyle = it.outline || it.color; each((l, y) => ctx.strokeText(l, 0, y));
    ctx.lineWidth = fs * 0.19 * f.outline; ctx.strokeStyle = '#fff'; each((l, y) => ctx.strokeText(l, 0, y));
    ctx.fillStyle = it.color; each((l, y) => ctx.fillText(l, 0, y));
  }
  ctx.restore();
}
function toLocal(it, p) {
  const dx = p.x - it.x, dy = p.y - it.y, c = Math.cos(-it.r), s = Math.sin(-it.r);
  return { x: (dx * c - dy * s) / it.s, y: (dx * s + dy * c) / it.s };
}
function toWorld(it, lx, ly) {
  const c = Math.cos(it.r), s = Math.sin(it.r);
  return { x: it.x + lx * c - ly * s, y: it.y + lx * s + ly * c };
}
function hitItem(ph, p) {
  for (let i = ph.items.length - 1; i >= 0; i--) {
    const it = ph.items[i], l = toLocal(it, p), sz = itemSize(it);
    if (Math.abs(l.x) <= sz.w / 2 + 8 && Math.abs(l.y) <= sz.h / 2 + 8) return it;
  }
  return null;
}
const hk = () => { const w = editor.getBoundingClientRect().width; return w ? CW / w : 1; };
function handles(it) {
  const k = hk(), sz = itemSize(it), hw = (sz.w * it.s) / 2 + 10 * k, hh = (sz.h * it.s) / 2 + 10 * k;
  return { hw, hh, k, del: toWorld(it, hw, -hh), xf: toWorld(it, hw, hh), cp: toWorld(it, -hw, -hh) };
}
function drawSelection(ctx, it) {
  const { hw, hh, del, xf, cp, k } = handles(it);
  ctx.save();
  ctx.translate(it.x, it.y); ctx.rotate(it.r);
  ctx.setLineDash([7 * k, 5 * k]); ctx.lineWidth = 2.2 * k; ctx.strokeStyle = '#ff5fa2';
  ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
  ctx.restore();
  const dot = (p, fill, label) => {
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, 16 * k, 0, 6.28);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3 * k; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(17 * k)}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y + 1);
    ctx.restore();
  };
  dot(del, '#e8394d', '×');
  dot(xf, '#ff5fa2', '↻');
  dot(cp, '#3ddc97', '⧉');
}
function duplicateItem(it) {
  const ph = cur(); if (!it || !ph.items.includes(it)) return;
  const k = hk(), c = { ...it, x: Math.min(CW, it.x + 30 * k), y: Math.min(CH, it.y + 30 * k), magic: false };
  ph.items.push(c); ph.history.push({ t: 'item', item: c });
  ed.selected = c; markDirty(); updateThumb(ed.idx); toast('Copied ⧉', 1200);
}
function removeItem(it) {
  const ph = cur();
  ph.items = ph.items.filter(x => x !== it);
  if (ed.selected === it) ed.selected = null;
  sfx.tick(); markDirty(); updateThumb(ed.idx);
}

/* ---- pen strokes ---- */
function sparkle(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
function strokePath(ctx, p) {
  ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
  if (p.length === 1) { ctx.lineTo(p[0].x + 0.1, p[0].y + 0.1); return; }
  for (let i = 1; i < p.length - 1; i++) {
    ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
  }
  ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
}
function drawStroke(ctx, s) {
  const p = s.points;
  if (!p.length) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (s.mode) {
    case 'eraser':
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = s.size * 2.2; strokePath(ctx, p); ctx.stroke();
      break;
    case 'neon':
      ctx.shadowColor = s.color; ctx.shadowBlur = s.size * 1.6;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
      strokePath(ctx, p); ctx.stroke(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = Math.max(2, s.size * 0.35);
      ctx.stroke();
      break;
    case 'rainbow':
      ctx.lineWidth = s.size;
      if (p.length === 1) { ctx.strokeStyle = `hsl(${s.hue},90%,62%)`; strokePath(ctx, p); ctx.stroke(); break; }
      for (let i = 1; i < p.length; i++) {
        ctx.strokeStyle = `hsl(${(s.hue + i * 5) % 360},90%,62%)`;
        ctx.beginPath(); ctx.moveTo(p[i - 1].x, p[i - 1].y); ctx.lineTo(p[i].x, p[i].y); ctx.stroke();
      }
      break;
    case 'glitter':
      ctx.globalAlpha = 0.6; ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
      strokePath(ctx, p); ctx.stroke();
      ctx.globalAlpha = 1;
      for (const k of s.sparkles) { ctx.fillStyle = k.c; sparkle(ctx, k.x, k.y, k.r); }
      break;
    default:
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size;
      strokePath(ctx, p); ctx.stroke();
  }
  ctx.restore();
}
function addSparkles(s, pt) {
  const n = Math.random() < 0.7 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    s.sparkles.push({
      x: pt.x + (Math.random() - 0.5) * s.size * 1.8, y: pt.y + (Math.random() - 0.5) * s.size * 1.8,
      r: s.size * (0.3 + Math.random() * 0.5), c: Math.random() < 0.55 ? '#ffffff' : '#fff3a6',
    });
  }
}
function rebuildInk(ph) {
  const ctx = ph.ink.getContext('2d');
  ctx.clearRect(0, 0, CW, CH);
  ph.strokes.forEach(s => drawStroke(ctx, s));
}

/* ---- rendering ---- */
function renderPhoto(ph, ctx, { withSelection = false, live = null } = {}) {
  ctx.clearRect(0, 0, CW, CH);
  ctx.drawImage(ph.base, 0, 0);
  if (live) {
    tctx.clearRect(0, 0, CW, CH); tctx.drawImage(ph.ink, 0, 0); drawStroke(tctx, live);
    ctx.drawImage(tmp, 0, 0);
  } else ctx.drawImage(ph.ink, 0, 0);
  ph.items.forEach(it => drawItem(ctx, it));
  if (withSelection && ed.selected && ph.items.includes(ed.selected)) drawSelection(ctx, ed.selected);
}
function markDirty() { ed.dirty = true; }
/* selection bar under the photo: copy / front / colour / font / delete */
const selWheel = makeWheel($('#sel-wheel'), { get: () => ed.selected?.color || ed.textColor, set: setTextColor, size: 150 });
$('#sel-color').onclick = e => { e.stopPropagation(); selWheel.sync(); $('#sel-wheel-pop').classList.toggle('hidden'); sfx.tick(); };
document.addEventListener('pointerdown', e => {
  const pop = $('#sel-wheel-pop');
  if (!pop.classList.contains('hidden') && !pop.contains(e.target) && e.target !== $('#sel-color')) pop.classList.add('hidden');
});
$('#sel-copy').onclick = () => duplicateItem(ed.selected);
$('#sel-del').onclick = () => ed.selected && removeItem(ed.selected);
$('#sel-front').onclick = () => { const ph = cur(), it = ed.selected; if (!it) return; ph.items = ph.items.filter(x => x !== it).concat(it); markDirty(); updateThumb(ed.idx); };
$('#sel-font').onclick = () => { const it = ed.selected; if (it?.kind !== 'text') return; const i = FONTS.findIndex(f => f.id === it.font); restyleSelected({ font: FONTS[(i + 1) % FONTS.length].id }); };
function syncSelBar() {
  const it = ed.selected && cur()?.items.includes(ed.selected) ? ed.selected : null;
  $('#sel-bar').classList.toggle('hidden', !it);
  $('#deco-hint').classList.toggle('hidden', !!it);
  const isText = it?.kind === 'text';
  if (!isText) $('#sel-wheel-pop').classList.add('hidden');
  if (!it) return;
  $('#sel-color').classList.toggle('hidden', !isText); $('#sel-font').classList.toggle('hidden', !isText);
  if (isText) { $('#sel-font').textContent = 'Aa ' + fontOf(it).label; $('#sel-color').style.background = it.color; }
}
(function loop() {
  if (ed.dirty && state.photos.length && $('#screen-decorate').classList.contains('active')) {
    ed.dirty = false;
    renderPhoto(cur(), ectx, { withSelection: true, live: ed.drawing });
    syncSelBar();
  }
  requestAnimationFrame(loop);
})();

function photoCanvas(ph) { const c = mk(CW, CH); renderPhoto(ph, c.getContext('2d')); return c; }
function updateThumb(i) {
  const t = $$('#thumbs canvas')[i];
  if (!t) return;
  t.getContext('2d').drawImage(photoCanvas(state.photos[i]), 0, 0, t.width, t.height);
}

/* ---- pointer input ---- */
function pt(e) {
  const r = editor.getBoundingClientRect();
  const bw = 0;
  return {
    x: ((e.clientX - r.left - bw) / (r.width - bw * 2)) * CW,
    y: ((e.clientY - r.top - bw) / (r.height - bw * 2)) * CH,
  };
}
const fingers = new Map();
function startPinch() {
  const [a, b] = [...fingers.values()], ph = cur();
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const it = (ed.selected && ph.items.includes(ed.selected)) ? ed.selected : hitItem(ph, mid);
  ed.drawing = null;
  if (!it) { ed.drag = null; return; }
  ed.selected = it;
  ed.drag = { type: 'pinch', it, s0: it.s, r0: it.r, d0: Math.hypot(b.x - a.x, b.y - a.y), a0: Math.atan2(b.y - a.y, b.x - a.x) };
}
editor.addEventListener('pointerdown', e => {
  e.preventDefault();
  editor.setPointerCapture(e.pointerId);
  const p = pt(e), ph = cur();
  fingers.set(e.pointerId, p);
  if (fingers.size === 2) { startPinch(); markDirty(); return; }
  if (fingers.size > 2) return;
  if (ed.tool === 'pen') {
    ed.drawing = {
      mode: ed.pen.mode, color: ed.pen.color, size: ed.pen.size,
      points: [p], sparkles: [], hue: Math.floor(Math.random() * 360),
    };
    if (ed.pen.mode === 'glitter') addSparkles(ed.drawing, p);
    markDirty(); return;
  }
  const sel = ed.selected && ph.items.includes(ed.selected) ? ed.selected : null;
  if (sel) {
    const h = handles(sel), R = 24 * h.k;
    if (Math.hypot(p.x - h.del.x, p.y - h.del.y) < R) { removeItem(sel); return; }
    if (Math.hypot(p.x - h.cp.x, p.y - h.cp.y) < R) { duplicateItem(sel); return; }
    if (Math.hypot(p.x - h.xf.x, p.y - h.xf.y) < R) {
      ed.drag = { type: 'xf', it: sel, s0: sel.s, r0: sel.r, a0: Math.atan2(p.y - sel.y, p.x - sel.x), d0: Math.hypot(p.x - sel.x, p.y - sel.y) };
      return;
    }
  }
  const hit = hitItem(ph, p);
  if (hit) {
    ed.selected = hit; ed.picked = true;
    ph.items = ph.items.filter(x => x !== hit).concat(hit); // bring to front
    ed.drag = { type: 'move', it: hit, ox: hit.x - p.x, oy: hit.y - p.y };
    editor.style.cursor = 'grabbing';
  } else ed.selected = null;
  markDirty();
});
editor.addEventListener('pointermove', e => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, pt(e));
  if (!ed.drawing && !ed.drag) return;
  const p = pt(e);
  if (ed.drag?.type === 'pinch') {
    if (fingers.size < 2) return;
    const [a, b] = [...fingers.values()], d = ed.drag, it = d.it;
    it.s = Math.max(0.15, Math.min(8, d.s0 * Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, d.d0)));
    it.r = d.r0 + Math.atan2(b.y - a.y, b.x - a.x) - d.a0;
    markDirty(); return;
  }
  if (ed.drawing) {
    const pts = ed.drawing.points, last = pts[pts.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return;
    pts.push(p);
    if (ed.drawing.mode === 'glitter') addSparkles(ed.drawing, p);
  } else if (ed.drag.type === 'move') {
    ed.drag.it.x = Math.max(0, Math.min(CW, p.x + ed.drag.ox));
    ed.drag.it.y = Math.max(0, Math.min(CH, p.y + ed.drag.oy));
  } else {
    const d = ed.drag, it = d.it;
    const dist = Math.hypot(p.x - it.x, p.y - it.y), ang = Math.atan2(p.y - it.y, p.x - it.x);
    it.s = Math.max(0.15, Math.min(8, d.s0 * dist / Math.max(1, d.d0)));
    it.r = d.r0 + (ang - d.a0);
  }
  markDirty();
});
function endPointer(e) {
  fingers.delete(e?.pointerId);
  if (ed.drag?.type === 'pinch' && fingers.size) { ed.drag = null; markDirty(); return; }
  const ph = cur();
  if (ed.drawing) {
    ph.strokes.push(ed.drawing);
    drawStroke(ph.ink.getContext('2d'), ed.drawing);
    ph.history.push({ t: 'stroke', s: ed.drawing });
    ed.drawing = null;
    updateThumb(ed.idx);
  }
  if (ed.drag) { ed.drag = null; editor.style.cursor = ''; updateThumb(ed.idx); }
  markDirty();
}
editor.addEventListener('pointerup', endPointer);
editor.addEventListener('pointercancel', endPointer);

/* ---- undo / clear ---- */
function undo() {
  const ph = cur(), h = ph.history.pop();
  if (!h) { toast('Nothing to undo'); return; }
  if (h.t === 'stroke') { ph.strokes = h.s ? ph.strokes.filter(x => x !== h.s) : ph.strokes.slice(0, -1); rebuildInk(ph); }
  else { ph.items = ph.items.filter(x => x !== h.item); if (ed.selected === h.item) ed.selected = null; }
  sfx.tick(); markDirty(); updateThumb(ed.idx);
}
$('#btn-undo').onclick = undo;
$('#btn-clear').onclick = () => {
  const ph = cur();
  if (!ph.strokes.length && !ph.items.length) return;
  if (!confirm('Erase all drawings and stamps on this photo?')) return;
  ph.strokes = []; ph.items = []; ph.history = []; ed.selected = null;
  rebuildInk(ph); markDirty(); updateThumb(ed.idx);
};

/* ---- keyboard ---- */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if ($('#screen-shoot').classList.contains('active') && (e.code === 'Space' || e.key === 'Enter')) {
    e.preventDefault(); if (!$('#btn-shoot').disabled) runShoot(); return;
  }
  if ($('#screen-decorate').classList.contains('active')) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && ed.selected) { e.preventDefault(); removeItem(ed.selected); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && ed.selected) { e.preventDefault(); duplicateItem(ed.selected); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && ed.selected) { ed.clip = ed.selected; toast('Copied ⧉ (⌘V to paste)', 1400); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && ed.clip) {
      e.preventDefault(); const c = { ...ed.clip, x: CW / 2, y: CH / 2, magic: false };
      cur().items.push(c); cur().history.push({ t: 'item', item: c }); ed.selected = c; markDirty(); updateThumb(ed.idx);
    }
  }
});

/* ---- photo switching ---- */
function selectPhoto(i) {
  ed.idx = i; ed.selected = null; ed.drawing = null; ed.drag = null;
  $$('#thumbs canvas').forEach((c, j) => c.classList.toggle('active', j === i));
  $$('#thumbs .th-item').forEach((c, j) => c.classList.toggle('active', j === i));
  markDirty();
}
function renderThumbs() {
  const th = $('#thumbs');
  th.innerHTML = '';
  const one = state.photos.length === 1;
  state.photos.forEach((ph, i) => {
    const w = document.createElement('div'); w.className = 'th-item';
    const c = mk(192, Math.round(192 * CH / CW));
    c.onclick = () => { selectPhoto(i); sfx.tick(); };
    w.appendChild(c);
    if (!one) {
      const x = document.createElement('button'); x.className = 'th-del'; x.type = 'button';
      x.title = 'Delete this photo'; x.setAttribute('aria-label', `Delete photo ${i + 1}`); x.textContent = '×';
      x.onclick = e => { e.stopPropagation(); deletePhoto(i); };
      w.appendChild(x);
    }
    const n = document.createElement('div'); n.className = 'num'; n.textContent = `♡ ${i + 1}`;
    w.appendChild(n);
    th.appendChild(w);
    updateThumb(i);
  });
}
function deletePhoto(i) {
  if (state.photos.length <= 1) return;
  if (!confirm(`Delete photo ${i + 1}? It can't be brought back.`)) return;
  state.photos.splice(i, 1);
  const idx = ed.idx > i ? ed.idx - 1 : Math.min(ed.idx, state.photos.length - 1);
  renderThumbs(); selectPhoto(idx); window.magicSyncNav?.();
  sfx.pop(); toast(`Photo deleted · ${state.photos.length} left ♡`);
}
function enterDecorate() {
  ed.idx = 0; ed.selected = null; ed.finishing = false;
  editor.width = CW; editor.height = CH; tmp.width = CW; tmp.height = CH;
  renderThumbs();
  setTool('pen');
  buildStamps('kawaii');
  window.magicWarmup?.();
  buildFontPickers();
  selectPhoto(0);
  show('screen-decorate');
  renderMusicBtn();
  music.start();
}
$('#btn-done').onclick = () => finish();

function renderMusicBtn() { $('#btn-music').textContent = state.music ? '🎵 Music on' : '🎵 Music off'; $('#btn-music').classList.toggle('off', !state.music); }
$('#btn-music').onclick = () => {
  state.music = !state.music; renderMusicBtn();
  if (state.music) { if (state.muted) toast('Sound is muted (🔇 top right)'); music.start(); } else music.stop();
};

/* ============================================================
   5. Final composite + share/download
   ============================================================ */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const THEMES = {
  ...MODERN_THEMES,
  candy: {
    decos: ['candy', 'bow', 'heart', 'hat'], ink: '#e8394d',
    paint(ctx, W, H) {
      ctx.fillStyle = '#fff5f5'; ctx.fillRect(0, 0, W, H);
      const D = Math.hypot(W, H);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f15b6c'; for (let x = -D; x < D; x += 110) ctx.fillRect(x, -D, 48, 2 * D);
      ctx.fillStyle = '#8fe3bd'; for (let x = -D + 66; x < D; x += 110) ctx.fillRect(x, -D, 12, 2 * D);
      ctx.restore();
    },
  },
  night: {
    decos: ['star', 'snowflake', 'sparkle', 'snowman'], ink: '#3b4fa8',
    paint(ctx, W, H) {
      const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
      g.addColorStop(0, '#1d2b64'); g.addColorStop(1, '#4a5fc1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const r = rng(7);
      for (let i = 0; i < (W * H) / 9000; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
        ctx.beginPath(); ctx.arc(r() * W, r() * H, 1 + r() * 3.5, 0, 6.28); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,246,180,.9)';
      for (let i = 0; i < 26; i++) sparkle(ctx, r() * W, r() * H, 8 + r() * 14);
      ctx.fillStyle = '#eef6ff';
      ctx.beginPath(); ctx.moveTo(0, H);
      ctx.bezierCurveTo(W * 0.2, H - 220, W * 0.45, H - 120, W * 0.6, H - 190);
      ctx.bezierCurveTo(W * 0.75, H - 250, W * 0.9, H - 150, W, H - 200);
      ctx.lineTo(W, H); ctx.fill();
    },
  },
  ginger: {
    decos: ['ginger', 'heart', 'ginger', 'candy'], ink: '#a0582a',
    paint(ctx, W, H) {
      ctx.fillStyle = '#d39258'; ctx.fillRect(0, 0, W, H);
      const small = ['heart', 'candy', 'star'];
      tile(ctx, W, H, 150, (r, c) => (r + c) % 2
        ? { id: small[(r * 3 + c) % 3], size: 52 }
        : { id: 'ginger', size: 104 });
      ctx.save();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([22, 16]);
      roundRect(ctx, 22, 22, W - 44, H - 44, 30); ctx.stroke();
      ctx.restore();
    },
  },
  snowy: {
    decos: ['santa', 'reindeer', 'reindeer', 'santa'], ink: '#3b6fd8',
    paint(ctx, W, H) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#bfe0ff'); g.addColorStop(1, '#eef7ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const r = rng(11);
      for (let i = 0; i < (W * H) / 7000; i++) {
        ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 5, 0, 6.28);
        ctx.fillStyle = '#fff'; ctx.fill();
      }
      tile(ctx, W, H, 170, (row, c) => {
        const k = (row * 2 + c) % 4;
        if (k === 1 || k === 3) return { id: 'snowflake', size: 46 };
        return { id: k === 0 ? 'santa' : 'reindeer', size: 112 };
      });
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(0, H);
      ctx.bezierCurveTo(W * 0.2, H - 150, W * 0.45, H - 70, W * 0.6, H - 130);
      ctx.bezierCurveTo(W * 0.75, H - 180, W * 0.9, H - 90, W, H - 140);
      ctx.lineTo(W, H); ctx.fill();
    },
  },
  plaid: {
    decos: ['holly', 'present', 'bow', 'tree'], ink: '#b51f33',
    paint(ctx, W, H) {
      ctx.fillStyle = '#c0263a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(20,90,50,.55)';
      for (let y = 80; y < H; y += 170) ctx.fillRect(0, y, W, 62);
      for (let x = 80; x < W; x += 170) ctx.fillRect(x, 0, 62, H);
      ctx.fillStyle = 'rgba(255,215,80,.65)';
      for (let y = 160; y < H; y += 170) ctx.fillRect(0, y, W, 5);
      for (let x = 160; x < W; x += 170) ctx.fillRect(x, 0, 5, H);
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      for (let y = 30; y < H; y += 170) ctx.fillRect(0, y, W, 3);
      for (let x = 30; x < W; x += 170) ctx.fillRect(x, 0, 3, H);
    },
  },
};

/* repeat stickers across the background like wallpaper */
function tile(ctx, W, H, step, pick) {
  for (let r = 0, y = step / 3; y < H + step; y += step, r++) {
    for (let c = 0, x = (r % 2) * step / 2; x < W + step; x += step, c++) {
      const p = pick(r, c);
      if (p) stickerAt(ctx, p.id, x, y, p.size, (r + c) % 2 ? 0.16 : -0.16, false);
    }
  }
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function stickerAt(ctx, id, x, y, size, rot, shadow = true) {
  const d = STICKERS[id], k = size / Math.max(d.w, d.h);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; }
  ctx.drawImage(d.img, -d.w * k / 2, -d.h * k / 2, d.w * k, d.h * k);
  ctx.restore();
}
function outlinedText(ctx, text, x, y, size, color, font) {
  ctx.save();
  ctx.font = `${size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.34; ctx.strokeStyle = color; ctx.strokeText(text, x, y);
  ctx.lineWidth = size * 0.18; ctx.strokeStyle = '#fff'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
}

function drawFilmHoles(ctx, s) {
  const hole = (x, y, w, h) => { roundRect(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fill(); };
  ctx.save();
  if (s.film === 'vstrip') {
    const top = 30, bot = s.H - s.FOOT + 10;
    ctx.fillStyle = 'rgba(60,30,40,.35)';
    [s.M / 2, s.W - s.M / 2].forEach(x => { roundRect(ctx, x - 32, top - 20, 64, bot - top + 40, 14); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let y = top; y <= bot; y += 64) [s.M / 2, s.W - s.M / 2].forEach(x => hole(x, y, 30, 38));
  } else if (s.film === 'hstrip') {
    const ys = [s.TOP / 2, s.TOP + s.ch + PAD * 2 + 52];
    ctx.fillStyle = 'rgba(60,30,40,.35)';
    ys.forEach(y => { roundRect(ctx, 20, y - 32, s.W - 40, 64, 14); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let x = 50; x <= s.W - 40; x += 64) ys.forEach(y => hole(x, y, 38, 30));
  }
  ctx.restore();
}

function buildComposite() {
  const T = THEMES[state.theme];
  const s = layoutSpec(state.style, state.photos.length, T, { cw: CW, ch: CH });
  const { W, H } = s, cw = s.cw + PAD * 2, ch = s.ch + PAD * 2;
  const c = mk(W, H), ctx = c.getContext('2d');
  T.paint(ctx, W, H);
  if (!T.modern) drawFilmHoles(ctx, s);

  state.photos.forEach((ph, i) => {
    if (T.drawPhoto) { T.drawPhoto(ctx, photoCanvas(ph), s.cells[i], s, i); return; }
    const { x, y } = s.cells[i];
    const tilt = s.film ? 0 : (i % 2 ? 1 : -1) * 0.008;
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(tilt); ctx.translate(-cw / 2, -ch / 2);
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    roundRect(ctx, 0, 0, cw, ch, 26); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, PAD, PAD, s.cw, s.ch, 14); ctx.clip();
    ctx.drawImage(photoCanvas(ph), PAD, PAD);
    ctx.restore();
  });

  if (T.finish) { T.finish(ctx, s); return c; }

  // corner decorations
  const [d1, d2, d3, d4] = T.decos;
  const big = Math.max(W, H) > 2000 ? 1.4 : 1;
  stickerAt(ctx, d1, 70 * big, s.decoY, 150 * big, -0.35);
  stickerAt(ctx, d2, W - 70 * big, s.decoY, 140 * big, 0.3);

  // footer: "Merry Christmas" + date (two lines on narrow sheets)
  const font = '"Mochiy Pop One", "Fredoka", sans-serif';
  const want = Math.round(64 * big), maxW = W - 2 * s.M - 260 * big;
  const fit = (t, sz) => { ctx.font = `${sz}px ${font}`; const w = ctx.measureText(t).width; return w > maxW ? Math.floor(sz * maxW / w) : sz; };
  const D = dateBits();
  let lines = [`Merry Christmas ♡ ${D.ymd}`];
  let size = fit(lines[0], want);
  if (size < want * 0.85) { lines = ['Merry Christmas ♡', D.ymd]; size = Math.min(fit(lines[0], want), want); }
  ctx.font = `${size}px ${font}`;
  const tw = Math.max(...lines.map(t => ctx.measureText(t).width));
  const lh = size * 1.25, top = s.footY - (lines.length - 1) * lh / 2;
  lines.forEach((t, i) => outlinedText(ctx, t, W / 2, top + i * lh, size, T.ink, font));
  stickerAt(ctx, d3, W / 2 - tw / 2 - 95 * big, s.footY - 6, 140 * big, -0.2);
  stickerAt(ctx, d4, W / 2 + tw / 2 + 95 * big, s.footY - 6, 140 * big, 0.18);
  return c;
}

const toBlob = (c, q = 0.92) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
function stamp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function finish() {
  if (ed.finishing) return;
  ed.finishing = true;
  music.stop();
  ed.selected = null; ed.drawing = null; ed.drag = null;
  $('#final-img').classList.remove('ready');
  $('#printing').classList.remove('hidden');
  $('#include-singles').checked = false;
  $('#include-gif').checked = false;
  $('#include-gif-label').textContent = 'Also include the video (for Instagram)';
  const many = state.photos.length > 1;
  $('#gif-row').classList.toggle('hidden', !many); $('#include-gif-row').classList.toggle('hidden', !many);
  $('#btn-gif').disabled = true; $('#btn-gif').textContent = '🎬 Download video'; $('#gif-status').textContent = 'Making your video…';
  $('#gif-preview').removeAttribute('src'); $('#gif-preview').classList.add('hidden'); $('#gif-img').classList.add('hidden'); $('#gif-img').removeAttribute('src');
  show('screen-final');
  sfx.chime();
  const fontsWanted = ['80px "Mochiy Pop One"', ...(THEMES[state.theme].fonts || [])];
  try { await Promise.race([Promise.all(fontsWanted.map(f => document.fonts.load(f))), sleep(4000)]); } catch (e) { }
  await sleep(600);
  const comp = buildComposite();
  const name = `christmas-photos_${stamp()}`;
  const blob = await toBlob(comp);
  const singles = [];
  for (let i = 0; i < state.photos.length; i++) {
    singles.push(new File([await toBlob(photoCanvas(state.photos[i]))], `${name}_photo${i + 1}.jpg`, { type: 'image/jpeg' }));
  }
  if (state.final?.url) URL.revokeObjectURL(state.final.url);
  if (state.final?.gifUrl) URL.revokeObjectURL(state.final.gifUrl);
  state.final = { file: new File([blob], `${name}.jpg`, { type: 'image/jpeg' }), singles, url: URL.createObjectURL(blob) };
  if (many) {
    const fin = state.final;
    makeClip(state.photos.map(photoCanvas), p => {
      if (state.final === fin) $('#gif-status').textContent = `Making your video… ${Math.round(p * 100)}%`;
    }).then(({ blob, ext, kind }) => {
      if (state.final !== fin) return;
      fin.gif = new File([blob], `${name}.${ext}`, { type: blob.type });
      fin.gifUrl = URL.createObjectURL(blob);
      if (kind === 'video') {
        const v = $('#gif-preview'); v.src = fin.gifUrl; v.classList.remove('hidden'); v.play().catch(() => {});
        $('#gif-status').textContent = 'Instagram-ready · 9:16 MP4';
      } else {
        const im = $('#gif-img'); im.src = fin.gifUrl; im.classList.remove('hidden');
        $('#btn-gif').textContent = '🎞 Download GIF'; $('#include-gif-label').textContent = 'Also include the GIF';
        $('#gif-status').textContent = 'This browser can\'t make video, so here\'s a GIF';
      }
      $('#btn-gif').disabled = false;
    }).catch(err => { console.error(err); $('#gif-status').textContent = 'The video didn\'t work this time.'; });
  }
  const img = $('#final-img');
  img.src = state.final.url;
  $('#printing').classList.add('hidden');
  img.classList.add('ready');
  confetti.burst();
}

function filesToSend() {
  const f = [state.final.file];
  if ($('#include-singles').checked) f.push(...state.final.singles);
  if ($('#include-gif').checked && state.final.gif) f.push(state.final.gif);
  return f;
}
function saveFile(f) {
  const a = document.createElement('a'), url = URL.createObjectURL(f);
  a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
$('#btn-gif').onclick = () => {
  if (!state.final?.gif) return; saveFile(state.final.gif);
  toast(state.final.gif.type === 'image/gif' ? 'GIF saved to your Downloads folder 🎞' : 'Video saved to your Downloads folder 🎬');
};
$('#btn-share').onclick = async () => {
  if (!state.final) return;
  const files = filesToSend();
  if (navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({ files, title: 'Merry Christmas ♡' });
      toast('Sent! ♡ Check your phone');
    } catch (e) {
      if (e.name !== 'AbortError') toast('Sharing didn\'t work. Try Download instead.');
    }
  } else {
    toast('This browser can\'t share files. On a Mac, open this page in Safari to use AirDrop, or use Download.', 6000);
  }
};
$('#btn-download').onclick = async () => {
  if (!state.final) return;
  for (const f of filesToSend()) { saveFile(f); await sleep(350); }
  toast('Saved to your Downloads folder ♡');
};
$('#btn-restart').onclick = () => {
  if (!confirm('Start over? Make sure you\'ve saved or sent your photos first ♡')) return;
  stopCam(); music.stop();
  state.photos = [];
  if (state.final?.url) URL.revokeObjectURL(state.final.url);
  if (state.final?.gifUrl) URL.revokeObjectURL(state.final.gifUrl);
  state.final = null;
  sfx.pop();
  show('screen-title');
};

/* Redraw once fonts & stickers are ready (text stamps use the cute font) */
Promise.all([stickersReady, document.fonts?.ready]).then(() => markDirty());

/* Theme swatches & camera frame use the same artwork as the printed frame */
const modernFonts = Object.values(MODERN_THEMES).flatMap(T => T.fonts).map(f => document.fonts.load(f).catch(() => { }));
Promise.all([stickersReady, Promise.race([Promise.all(modernFonts), sleep(4000)])]).then(() => {
  const css = Object.entries(THEMES).map(([k, T]) => {
    const c = mk(600, 450); (T.swatch ? T.swatch.bind(T) : T.paint)(c.getContext('2d'), 600, 450);
    return `.theme-${k}{background:url(${c.toDataURL('image/jpeg', 0.85)}) center / cover !important}`;
  }).join('\n');
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
});
