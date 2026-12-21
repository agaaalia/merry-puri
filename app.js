/* Merry Puri ☆ — Christmas purikura-style photo booth */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));

const CW = 960, CH = 720;            // size of each photo (4:3)
const SHOT_SECONDS = 5;              // self timer per photo
const LAYOUTS = { 1: { cols: 1, rows: 1 }, 2: { cols: 2, rows: 1 }, 4: { cols: 2, rows: 2 }, 6: { cols: 2, rows: 3 } };

const state = {
  count: 4,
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
const sfx = {
  pop() { tone(660, 0.12, 'triangle', 0.15); tone(990, 0.1, 'triangle', 0.1, 0.05); },
  tick() { tone(1200, 0.05, 'triangle', 0.08); },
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
};
$('#btn-fs').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen not available here'));
};

/* ============================================================
   1. Title screen
   ============================================================ */
$('#mascot').innerHTML = `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">${MASCOT_SVG}</svg>`;
(function buildLogo() {
  const text = 'Merry Puri ☆';
  const colors = ['#e8394d', '#ff5fa2', '#1f9d55', '#f0a818', '#e8394d', '#3ddc97'];
  $('#logo').innerHTML = [...text].map((ch, i) => ch === ' '
    ? '<span class="sp"></span>'
    : `<span class="ch" style="color:${ch === '☆' ? '#ffcf4a' : colors[i % colors.length]};animation-delay:${0.5 + i * 0.08}s,${1.6 + i * 0.12}s">${ch}</span>`
  ).join('');
})();

$('#btn-start').onclick = () => { ac(); sfx.jingle(); show('screen-setup'); };

/* ============================================================
   2. Setup screen
   ============================================================ */
$$('#count-options .opt-card').forEach(b => b.onclick = () => {
  $$('#count-options .opt-card').forEach(x => x.classList.toggle('selected', x === b));
  state.count = +b.dataset.count; sfx.pop();
});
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
$('#btn-setup-back').onclick = () => { sfx.pop(); show('screen-title'); };
$('#btn-setup-next').onclick = () => { sfx.pop(); enterShoot(); };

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
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false,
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

function capture() {
  const vw = cam.videoWidth, vh = cam.videoHeight;
  const c = mk(CW, CH), ctx = c.getContext('2d');
  let sw = vw, sh = vh;
  if (vw / vh > CW / CH) sw = vh * CW / CH; else sh = vw * CH / CW;
  ctx.translate(CW, 0); ctx.scale(-1, 1);              // mirror, like a selfie
  ctx.drawImage(cam, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, CW, CH);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state.beauty) beautify(c);
  return c;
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
    const shot = capture();
    state.photos.push({ base: shot, ink: mk(CW, CH), strokes: [], items: [], history: [] });
    const slot = $$('#tray .slot')[i];
    slot.classList.add('filled');
    slot.innerHTML = `<img src="${shot.toDataURL('image/jpeg', 0.6)}" alt="">`;
    await sleep(900);
  }
  stopCam();
  camMsg('Yay! Let\'s decorate ♡');
  sfx.chime();
  await sleep(1700);
  camMsg('');
  state.shooting = false;
  enterDecorate();
}
$('#btn-shoot').onclick = runShoot;

/* ============================================================
   4. Decorate (rakugaki) screen
   ============================================================ */
const editor = $('#editor'), ectx = editor.getContext('2d');
const tmp = mk(CW, CH), tctx = tmp.getContext('2d');
const measure = mk(10, 10).getContext('2d');

const PEN_COLORS = ['#ff5fa2', '#e8394d', '#ff9f43', '#ffd93d', '#3ddc97', '#1f9d55', '#4fc3f7', '#3b5bdb', '#9b5de5', '#ffffff', '#8d5a3b', '#222222'];
const TEXT_COLORS = ['#e8394d', '#ff5fa2', '#ff9f43', '#f0a818', '#1f9d55', '#3ddc97', '#4fc3f7', '#3b5bdb', '#9b5de5', '#8d5a3b', '#5a2a3a', '#222222'];
const PEN_SIZES = [6, 12, 20, 32];

const ed = {
  idx: 0,
  tool: 'pen',
  pen: { mode: 'normal', color: '#ff5fa2', size: 12 },
  textColor: '#e8394d',
  drawing: null,
  drag: null,
  selected: null,
  dirty: true,
  finishing: false,
};
const cur = () => state.photos[ed.idx];

/* ---- build tool UI ---- */
function buildSwatches(el, colors, get, set) {
  el.innerHTML = colors.map(c => `<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
  const sync = () => $$('button', el).forEach(b => b.classList.toggle('active', b.dataset.c === get()));
  $$('button', el).forEach(b => b.onclick = () => { set(b.dataset.c); sync(); sfx.tick(); });
  sync();
}
buildSwatches($('#pen-colors'), PEN_COLORS, () => ed.pen.color, c => {
  ed.pen.color = c;
  if (ed.pen.mode === 'eraser' || ed.pen.mode === 'rainbow') setPenMode('normal');
});
buildSwatches($('#text-colors'), TEXT_COLORS, () => ed.textColor, c => ed.textColor = c);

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
  stamp: 'Click a stamp to add it · drag to move · pull the pink ↻ to resize & spin · × to remove',
  text: 'Type a message and press "Add text" · then drag it where you like',
};
function setTool(t) {
  ed.tool = t;
  $$('.tool-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  $$('.tab-body').forEach(b => b.classList.toggle('active', b.id === 'tab-' + t));
  editor.classList.toggle('move', t !== 'pen');
  if (t === 'pen') ed.selected = null;
  $('#deco-hint').textContent = HINTS[t];
  markDirty();
}
$$('.tool-tabs button').forEach(b => b.onclick = () => { setTool(b.dataset.tab); sfx.tick(); });

function buildStamps(sub) {
  $$('.sub-tabs button').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));
  const g = $('#stamp-grid');
  g.className = 'stamp-grid' + (sub === 'words' ? ' words' : '');
  if (sub === 'cute') {
    g.innerHTML = STICKER_DEFS.map(d => `<button data-id="${d.id}"><img src="${STICKERS[d.id].url}" alt="${d.id}"></button>`).join('');
    $$('button', g).forEach(b => b.onclick = () => addItem({ kind: 'img', id: b.dataset.id }));
  } else if (sub === 'emoji') {
    g.innerHTML = EMOJI_STAMPS.map(e => `<button data-e="${e}">${e}</button>`).join('');
    $$('button', g).forEach(b => b.onclick = () => addItem({ kind: 'emoji', ch: b.dataset.e }));
  } else {
    g.innerHTML = WORD_STAMPS.map((w, i) => `<button data-i="${i}" style="color:${w.color}">${w.text}</button>`).join('');
    $$('button', g).forEach(b => b.onclick = () => {
      const w = WORD_STAMPS[+b.dataset.i];
      addItem({ kind: 'text', text: w.text, color: w.color, size: 76 });
    });
  }
}
$$('.sub-tabs button').forEach(b => b.onclick = () => { buildStamps(b.dataset.sub); sfx.tick(); });

$('#btn-add-text').onclick = () => {
  const t = $('#text-input').value.trim();
  if (!t) { $('#text-input').focus(); toast('Type a message first ♡'); return; }
  addItem({ kind: 'text', text: t, color: ed.textColor, size: 80 });
  $('#text-input').value = '';
};
$('#text-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btn-add-text').click(); });

/* ---- items (stickers / emoji / text) ---- */
const textFont = it => `${it.size}px "Mochiy Pop One", "Fredoka", sans-serif`;
function itemSize(it) {
  if (it.kind === 'img') { const d = STICKERS[it.id]; return { w: d.w, h: d.h }; }
  if (it.kind === 'emoji') return { w: 150, h: 150 };
  measure.font = textFont(it);
  return { w: measure.measureText(it.text).width + it.size * 0.4, h: it.size * 1.4 };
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
  ed.selected = it;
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
    ctx.lineWidth = it.size * 0.36; ctx.strokeStyle = it.color; ctx.strokeText(it.text, 0, 0);
    ctx.lineWidth = it.size * 0.2; ctx.strokeStyle = '#fff'; ctx.strokeText(it.text, 0, 0);
    ctx.fillStyle = it.color; ctx.fillText(it.text, 0, 0);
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
function handles(it) {
  const sz = itemSize(it), hw = (sz.w * it.s) / 2 + 12, hh = (sz.h * it.s) / 2 + 12;
  return { hw, hh, del: toWorld(it, hw, -hh), xf: toWorld(it, hw, hh) };
}
function drawSelection(ctx, it) {
  const { hw, hh, del, xf } = handles(it);
  ctx.save();
  ctx.translate(it.x, it.y); ctx.rotate(it.r);
  ctx.setLineDash([14, 10]); ctx.lineWidth = 4; ctx.strokeStyle = '#ff5fa2';
  ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
  ctx.restore();
  const dot = (p, fill, label) => {
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, 6.28);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 28px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y + 1);
    ctx.restore();
  };
  dot(del, '#e8394d', '×');
  dot(xf, '#ff5fa2', '↻');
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
(function loop() {
  if (ed.dirty && state.photos.length && $('#screen-decorate').classList.contains('active')) {
    ed.dirty = false;
    renderPhoto(cur(), ectx, { withSelection: true, live: ed.drawing });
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
editor.addEventListener('pointerdown', e => {
  e.preventDefault();
  editor.setPointerCapture(e.pointerId);
  const p = pt(e), ph = cur();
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
    const h = handles(sel);
    if (Math.hypot(p.x - h.del.x, p.y - h.del.y) < 34) { removeItem(sel); return; }
    if (Math.hypot(p.x - h.xf.x, p.y - h.xf.y) < 34) {
      ed.drag = { type: 'xf', it: sel, s0: sel.s, r0: sel.r, a0: Math.atan2(p.y - sel.y, p.x - sel.x), d0: Math.hypot(p.x - sel.x, p.y - sel.y) };
      return;
    }
  }
  const hit = hitItem(ph, p);
  if (hit) {
    ed.selected = hit;
    ph.items = ph.items.filter(x => x !== hit).concat(hit); // bring to front
    ed.drag = { type: 'move', it: hit, ox: hit.x - p.x, oy: hit.y - p.y };
    editor.style.cursor = 'grabbing';
  } else ed.selected = null;
  markDirty();
});
editor.addEventListener('pointermove', e => {
  if (!ed.drawing && !ed.drag) return;
  const p = pt(e);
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
function endPointer() {
  const ph = cur();
  if (ed.drawing) {
    ph.strokes.push(ed.drawing);
    drawStroke(ph.ink.getContext('2d'), ed.drawing);
    ph.history.push({ t: 'stroke' });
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
  if (h.t === 'stroke') { ph.strokes.pop(); rebuildInk(ph); }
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
  }
});

/* ---- photo switching ---- */
function selectPhoto(i) {
  ed.idx = i; ed.selected = null; ed.drawing = null; ed.drag = null;
  $$('#thumbs canvas').forEach((c, j) => c.classList.toggle('active', j === i));
  markDirty();
}
function enterDecorate() {
  ed.idx = 0; ed.selected = null; ed.finishing = false;
  const th = $('#thumbs');
  th.innerHTML = '';
  state.photos.forEach((ph, i) => {
    const c = mk(192, 144);
    c.onclick = () => { selectPhoto(i); sfx.tick(); };
    th.appendChild(c);
    const n = document.createElement('div'); n.className = 'num'; n.textContent = `♡ ${i + 1}`;
    th.appendChild(n);
    updateThumb(i);
  });
  setTool('pen');
  buildStamps('cute');
  selectPhoto(0);
  show('screen-decorate');
}
$('#btn-done').onclick = () => finish();

/* ============================================================
   5. Final composite + share/download
   ============================================================ */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const THEMES = {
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

function buildComposite() {
  const L = LAYOUTS[state.count] || { cols: 2, rows: Math.ceil(state.count / 2) };
  const T = THEMES[state.theme];
  const PAD = 22, GAP = 46, M = 84, TOP = 90, FOOT = 200;
  const cw = CW + PAD * 2, ch = CH + PAD * 2;
  const W = M * 2 + L.cols * cw + (L.cols - 1) * GAP;
  const H = TOP + L.rows * ch + (L.rows - 1) * GAP + FOOT;
  const c = mk(W, H), ctx = c.getContext('2d');
  T.paint(ctx, W, H);

  state.photos.forEach((ph, i) => {
    const col = i % L.cols, row = Math.floor(i / L.cols);
    const x = M + col * (cw + GAP), y = TOP + row * (ch + GAP);
    const tilt = (i % 2 ? 1 : -1) * 0.008;
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2); ctx.rotate(tilt); ctx.translate(-cw / 2, -ch / 2);
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    roundRect(ctx, 0, 0, cw, ch, 26); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    roundRect(ctx, PAD, PAD, CW, CH, 14); ctx.clip();
    ctx.drawImage(photoCanvas(ph), PAD, PAD);
    ctx.restore();
  });

  // corner decorations
  const [d1, d2, d3, d4] = T.decos;
  stickerAt(ctx, d1, 70, 70, 150, -0.35);
  stickerAt(ctx, d2, W - 70, 66, 140, 0.3);

  // footer: a little "Merry Christmas" + date
  const fy = H - FOOT / 2 - 4;
  const d = new Date();
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const text = `Merry Christmas ♡ ${date}`;
  const font = '"Mochiy Pop One", "Fredoka", sans-serif';
  let size = 64;
  ctx.font = `${size}px ${font}`;
  const maxW = W - 2 * M - 320;
  if (ctx.measureText(text).width > maxW) size = Math.floor(size * maxW / ctx.measureText(text).width);
  ctx.font = `${size}px ${font}`;
  const tw = ctx.measureText(text).width;
  outlinedText(ctx, text, W / 2, fy, size, T.ink, font);
  stickerAt(ctx, d3, W / 2 - tw / 2 - 100, fy - 6, 150, -0.2);
  stickerAt(ctx, d4, W / 2 + tw / 2 + 100, fy - 6, 150, 0.18);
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
  ed.selected = null; ed.drawing = null; ed.drag = null;
  $('#final-img').classList.remove('ready');
  $('#printing').classList.remove('hidden');
  $('#include-singles').checked = false;
  show('screen-final');
  sfx.chime();
  try { await Promise.race([document.fonts.load('80px "Mochiy Pop One"'), sleep(2500)]); } catch (e) { }
  await sleep(600);
  const comp = buildComposite();
  const name = `christmas-photos_${stamp()}`;
  const blob = await toBlob(comp);
  const singles = [];
  for (let i = 0; i < state.photos.length; i++) {
    singles.push(new File([await toBlob(photoCanvas(state.photos[i]))], `${name}_photo${i + 1}.jpg`, { type: 'image/jpeg' }));
  }
  if (state.final?.url) URL.revokeObjectURL(state.final.url);
  state.final = { file: new File([blob], `${name}.jpg`, { type: 'image/jpeg' }), singles, url: URL.createObjectURL(blob) };
  const img = $('#final-img');
  img.src = state.final.url;
  $('#printing').classList.add('hidden');
  img.classList.add('ready');
  confetti.burst();
}

function filesToSend() {
  return $('#include-singles').checked ? [state.final.file, ...state.final.singles] : [state.final.file];
}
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
  for (const f of filesToSend()) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(f);
    a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    await sleep(350);
  }
  toast('Saved to your Downloads folder ♡');
};
$('#btn-restart').onclick = () => {
  if (!confirm('Start over? Make sure you\'ve saved or sent your photos first ♡')) return;
  stopCam();
  state.photos = [];
  if (state.final?.url) URL.revokeObjectURL(state.final.url);
  state.final = null;
  sfx.pop();
  show('screen-title');
};

/* Redraw once fonts & stickers are ready (text stamps use the cute font) */
Promise.all([stickersReady, document.fonts?.ready]).then(() => markDirty());

/* Theme swatches & camera frame use the same artwork as the printed frame */
stickersReady.then(() => {
  const css = Object.entries(THEMES).map(([k, T]) => {
    const c = mk(600, 450); T.paint(c.getContext('2d'), 600, 450);
    return `.theme-${k}{background:url(${c.toDataURL('image/jpeg', 0.85)}) center / cover !important}`;
  }).join('\n');
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
});
