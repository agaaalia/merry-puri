/* Colour wheel: pick any colour from the full spectrum.
   makeWheel(el, { get, set }) builds a hue/saturation disc, a brightness slider
   and a short row of recently used colours inside el. */
'use strict';

const wheelRecent = ['#ffffff', '#222222'];

function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
}
function hsvToHex(h, s, v) {
  const f = k => { const x = (k + h / 60) % 6; return v - v * s * Math.max(0, Math.min(x, 4 - x, 1)); };
  return '#' + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

function drawDisc(cv) {
  const S = cv.width, R = S / 2, ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - R + 0.5, dy = y - R + 0.5, r = Math.hypot(dx, dy), i = (y * S + x) * 4;
    if (r > R) continue;
    const hex = hsvToHex((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, Math.min(1, r / (R - 1)), 1);
    const n = parseInt(hex.slice(1), 16);
    d[i] = n >> 16 & 255; d[i + 1] = n >> 8 & 255; d[i + 2] = n & 255;
    d[i + 3] = r > R - 1 ? Math.round((R - r) * 255) : 255;       // soft edge
  }
  ctx.putImageData(img, 0, 0);
}
let discArt = null;   // the disc is the same everywhere: draw it once and copy it

function makeWheel(el, { get, set, size = 140 }) {
  el.classList.add('cwheel');
  el.innerHTML = `
    <div class="cw-disc" style="width:${size}px;height:${size}px"><canvas width="${size * 2}" height="${size * 2}"></canvas><i class="cw-mark"></i></div>
    <div class="cw-side">
      <div class="cw-now"><span></span><b></b></div>
      <div class="cw-recent"></div>
    </div>
    <label class="cw-bright"><span>☀︎</span><input type="range" min="0" max="100" step="1" aria-label="Brightness"></label>`;
  const disc = el.querySelector('.cw-disc'), cv = disc.querySelector('canvas'), mark = el.querySelector('.cw-mark');
  const slider = el.querySelector('input'), now = el.querySelector('.cw-now span'), hexLabel = el.querySelector('.cw-now b');
  if (!discArt) { discArt = document.createElement('canvas'); discArt.width = discArt.height = 320; drawDisc(discArt); }
  cv.getContext('2d').drawImage(discArt, 0, 0, cv.width, cv.height);

  let hsv = hexToHsv(get());
  function paint() {
    const hex = get();
    const a = hsv.h * Math.PI / 180, r = hsv.s * size / 2;
    mark.style.left = (size / 2 + Math.cos(a) * r) + 'px';
    mark.style.top = (size / 2 + Math.sin(a) * r) + 'px';
    mark.style.background = hsvToHex(hsv.h, hsv.s, 1);
    slider.value = Math.round(hsv.v * 100);
    slider.style.background = `linear-gradient(90deg, #000, ${hsvToHex(hsv.h, hsv.s, 1)})`;
    now.style.background = hex; hexLabel.textContent = hex.toUpperCase();
    el.querySelector('.cw-recent').innerHTML = wheelRecent.slice(0, 6).map(c => `<button type="button" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
  }
  function emit(final) {
    const hex = hsvToHex(hsv.h, hsv.s, hsv.v);
    set(hex);
    if (final) remember(hex);
    paint();
  }
  function fromPointer(e) {
    const b = disc.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2;
    hsv.h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    hsv.s = Math.min(1, Math.hypot(dx, dy) / (b.width / 2));
    if (hsv.v < 0.15) hsv.v = 1;           // picking a hue from black would show nothing
  }
  disc.addEventListener('pointerdown', e => {
    e.preventDefault(); disc.setPointerCapture(e.pointerId);
    fromPointer(e); emit(false);
    const move = ev => { fromPointer(ev); emit(false); };
    const up = () => { disc.removeEventListener('pointermove', move); disc.removeEventListener('pointerup', up); disc.removeEventListener('pointercancel', up); emit(true); };
    disc.addEventListener('pointermove', move); disc.addEventListener('pointerup', up); disc.addEventListener('pointercancel', up);
  });
  slider.addEventListener('input', () => { hsv.v = slider.value / 100; emit(false); });
  slider.addEventListener('change', () => emit(true));
  el.querySelector('.cw-recent').addEventListener('click', e => {
    const c = e.target.dataset?.c; if (!c) return;
    hsv = hexToHsv(c); set(c); remember(c); paint();
  });
  const api = { sync() { const c = get(); if (c && c !== hsvToHex(hsv.h, hsv.s, hsv.v)) hsv = hexToHsv(c); paint(); } };
  makeWheel.all.push(api);
  paint();
  return api;
}
makeWheel.all = [];
function remember(hex) {
  const i = wheelRecent.indexOf(hex); if (i >= 0) wheelRecent.splice(i, 1);
  wheelRecent.unshift(hex); wheelRecent.length = Math.min(wheelRecent.length, 6);
  makeWheel.all.forEach(w => w.sync());
}
