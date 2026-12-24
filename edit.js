/* Photo edit step (between the camera and decorating):
   Christmas filters, light & colour sliders, and crop (zoom + move).
   Every photo keeps its full camera frame in ph.raw; ph.base is rebuilt from it. */
'use strict';

const ADJUST = [
  { k: 'bright', label: 'Brightness', icon: '☀️' },
  { k: 'contrast', label: 'Contrast', icon: '🌗' },
  { k: 'sat', label: 'Saturation', icon: '🎨' },
  { k: 'high', label: 'Highlights', icon: '🔆' },
  { k: 'shadow', label: 'Shadows', icon: '🌑' },
  { k: 'warmth', label: 'Warmth', icon: '🔥' },
];
const ID = [0, 64, 128, 192, 255];
/* Filters: tone curves per channel (output at inputs 0/64/128/192/255), saturation, a colour wash and vignette */
const FILTERS = [
  { id: 'none', name: 'Original' },
  { id: 'evergreen', name: 'Evergreen', r: [0, 50, 114, 188, 250], g: [14, 78, 142, 206, 255], b: [12, 68, 128, 190, 248], sat: 1, wash: ['#178a55', 0.11], vig: 0.16 },
  { id: 'mistletoe', name: 'Mistletoe', r: [26, 74, 130, 194, 250], g: [38, 92, 150, 210, 255], b: [34, 86, 142, 202, 252], sat: 0.85, wash: ['#bff0d6', 0.1] },
  { id: 'pine', name: 'Pine Night', r: [0, 46, 108, 180, 240], g: [10, 64, 130, 196, 246], b: [16, 66, 124, 184, 236], sat: 0.8, wash: ['#0d3b2e', 0.12], vig: 0.32, contrast: 0.12 },
  { id: 'candy', name: 'Candy Cane', r: [10, 64, 128, 196, 255], g: [10, 62, 124, 192, 250], b: [22, 78, 142, 206, 255], sat: 0.95, wash: ['#ffc2d4', 0.08] },
  { id: 'velvet', name: 'Red Velvet', r: [0, 60, 134, 204, 255], g: [0, 48, 116, 188, 246], b: [4, 50, 112, 180, 238], sat: 1.15, contrast: 0.14, vig: 0.3 },
  { id: 'cocoa', name: 'Cocoa', r: [22, 80, 142, 202, 250], g: [14, 64, 122, 184, 238], b: [6, 48, 100, 160, 214], sat: 0.88, vig: 0.24 },
  { id: 'tinsel', name: 'Gold Tinsel', r: [8, 70, 140, 208, 255], g: [4, 64, 130, 198, 250], b: [4, 54, 114, 176, 232], sat: 1.08, contrast: 0.06 },
  { id: 'frosty', name: 'Frosty', r: [10, 60, 118, 186, 246], g: [14, 68, 130, 196, 252], b: [30, 86, 148, 212, 255], sat: 0.82, wash: ['#dff1ff', 0.08] },
  { id: 'snowday', name: 'Snow Day', r: [24, 86, 150, 210, 255], g: [24, 86, 150, 210, 255], b: [30, 92, 156, 214, 255], sat: 0.95, contrast: -0.1 },
  { id: 'vintage', name: 'Vintage Card', r: [40, 86, 138, 194, 238], g: [32, 76, 126, 182, 228], b: [28, 64, 108, 160, 204], sat: 0.78, vig: 0.26 },
  { id: 'aurora', name: 'Northern Lights', r: [8, 54, 124, 200, 255], g: [18, 74, 136, 196, 246], b: [36, 90, 140, 192, 240], sat: 1.05, wash: ['#7b5cff', 0.05] },
  { id: 'silent', name: 'Silent Night', mono: true, r: [10, 58, 124, 196, 250], g: [10, 58, 124, 196, 250], b: [18, 66, 130, 198, 250], contrast: 0.1, vig: 0.2 },
];
const FILTER_BY_ID = Object.fromEntries(FILTERS.map(f => [f.id, f]));
const freshEdit = () => ({ zoom: 1, cx: 0.5, cy: 0.5, filter: 'none', amt: 100, bright: 0, contrast: 0, sat: 0, high: 0, shadow: 0, warmth: 0 });

/* ---------- the camera frame, kept whole so it can be cropped later ---------- */
function captureRaw() {
  const vw = cam.videoWidth, vh = cam.videoHeight, k = Math.min(1, 2560 / Math.max(vw, vh));
  const c = mk(Math.round(vw * k), Math.round(vh * k)), ctx = c.getContext('2d');
  ctx.translate(c.width, 0); ctx.scale(-1, 1);              // mirror, like a selfie
  ctx.drawImage(cam, 0, 0, c.width, c.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state.beauty) beautify(c);
  return c;
}
function newPhoto(raw) {
  const ph = { raw, edit: freshEdit(), base: mk(CW, CH), ink: mk(CW, CH), strokes: [], items: [], history: [] };
  renderEdit(ph);
  return ph;
}

/* crop rectangle in raw pixels for the photo's zoom and centre */
function cropRect(ph) {
  const R = ph.raw, e = ph.edit, a = CW / CH;
  let w = R.width, h = R.height;
  if (w / h > a) w = h * a; else h = w / a;
  w /= e.zoom; h /= e.zoom;
  const x = Math.min(Math.max(e.cx * R.width - w / 2, 0), R.width - w);
  const y = Math.min(Math.max(e.cy * R.height - h / 2, 0), R.height - h);
  return { x, y, w, h };
}
function clampCentre(ph) {
  const c = cropRect(ph);
  ph.edit.cx = (c.x + c.w / 2) / ph.raw.width; ph.edit.cy = (c.y + c.h / 2) / ph.raw.height;
}

/* ---------- colour maths ---------- */
function curveLUT(pts, amt) {
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const seg = Math.min(3, Math.floor(i / 64)), t = (i - ID[seg]) / (ID[seg + 1] - ID[seg]);
    const p0 = pts[Math.max(0, seg - 1)], p1 = pts[seg], p2 = pts[seg + 1], p3 = pts[Math.min(4, seg + 2)];
    const m1 = (p2 - p0) / 2, m2 = (p3 - p1) / 2;          // Catmull-Rom through the points
    const t2 = t * t, t3 = t2 * t;
    const v = (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
    lut[i] = i + (v - i) * amt;
  }
  return lut;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function buildLook(e) {
  const F = FILTER_BY_ID[e.filter] || FILTERS[0], k = F.id === 'none' ? 0 : e.amt / 100;
  // tone curve on brightness: user brightness / contrast / highlights / shadows + the filter's contrast
  const tone = new Int16Array(256);
  const con = e.contrast / 100 * (e.contrast > 0 ? 0.7 : 0.55) + (F.contrast || 0) * k;
  for (let i = 0; i < 256; i++) {
    let v = i / 255;
    if (e.bright > 0) v = Math.pow(v, 1 - e.bright / 100 * 0.45) + e.bright / 100 * 0.04;
    else if (e.bright < 0) v = Math.pow(v, 1 - e.bright / 100 * 0.8) + e.bright / 100 * 0.03;
    v += e.shadow / 100 * 0.28 * (1 - smooth(0, 0.6, v)) * (e.shadow > 0 ? 1 : v * 2 + 0.25);
    v += e.high / 100 * 0.26 * smooth(0.4, 1, v);
    v = (v - 0.5) * (1 + con) + 0.5;
    tone[i] = Math.round(Math.min(1, Math.max(0, v)) * 255) - i;
  }
  const sat = (1 + e.sat / 100 * (e.sat > 0 ? 0.8 : 1)) * (F.mono ? 1 - k : 1 + ((F.sat ?? 1) - 1) * k);
  const ch = ['r', 'g', 'b'].map((c, n) => {
    const base = curveLUT(F[c] || ID, k), lut = new Uint8ClampedArray(256);
    const warm = e.warmth / 100 * (n === 0 ? 18 : n === 2 ? -22 : 2);
    let wash = null;
    if (F.wash) { const m = parseInt(F.wash[0].slice(1), 16); wash = [(m >> 16) & 255, (m >> 8) & 255, m & 255][n]; }
    for (let i = 0; i < 256; i++) {
      let v = base[i] + warm;
      if (wash != null) v += (wash - v) * F.wash[1] * k;
      lut[i] = v;
    }
    return lut;
  });
  return { tone, sat, r: ch[0], g: ch[1], b: ch[2], vig: (F.vig || 0) * k };
}
function applyLook(ctx, w, h, look) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data, { tone, sat, r: R, g: G, b: B } = look;
  const plain = sat === 1;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const L = (77 * r + 150 * g + 29 * b) >> 8, t = tone[L];
    let r1 = r + t, g1 = g + t, b1 = b + t;
    if (!plain) { const L1 = L + t; r1 = L1 + (r1 - L1) * sat; g1 = L1 + (g1 - L1) * sat; b1 = L1 + (b1 - L1) * sat; }
    d[i] = R[r1 < 0 ? 0 : r1 > 255 ? 255 : r1 | 0];
    d[i + 1] = G[g1 < 0 ? 0 : g1 > 255 ? 255 : g1 | 0];
    d[i + 2] = B[b1 < 0 ? 0 : b1 > 255 ? 255 : b1 | 0];
  }
  ctx.putImageData(img, 0, 0);
  if (look.vig > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,8,12,${look.vig})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
/* draw the photo with its crop (and, unless plain, its look) onto ctx at w×h */
function drawEdited(ph, ctx, w, h, plain = false) {
  const c = cropRect(ph);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(ph.raw, c.x, c.y, c.w, c.h, 0, 0, w, h);
  if (!plain) applyLook(ctx, w, h, buildLook(ph.edit));
}
function renderEdit(ph) {
  if (ph.base.width !== CW || ph.base.height !== CH) { ph.base.width = CW; ph.base.height = CH; }
  drawEdited(ph, ph.base.getContext('2d', { willReadFrequently: true }), CW, CH);
  ph.faces = null;                      // Magic finds faces again on the new picture
}

/* ---------- screen ---------- */
const pe = { idx: 0, tab: 'filter', compare: false, queued: false, drag: null, pts: new Map() };
const ecv = $('#edit-canvas'), ecx = ecv.getContext('2d');
const curPh = () => state.photos[pe.idx];

function editHint() {
  $('#edit-hint').textContent = pe.tab === 'crop'
    ? 'Drag the photo to move it · pinch or use the slider to zoom'
    : 'Press and hold the photo (or 👁) to compare with the original';
}
function drawEditView() {
  pe.queued = false;
  const ph = curPh(); if (!ph) return;
  if (pe.compare) drawEdited(ph, ecx, CW, CH, true);
  else ecx.drawImage(ph.base, 0, 0);
  if (pe.tab === 'crop') {           // rule-of-thirds grid while cropping
    ecx.save(); ecx.strokeStyle = 'rgba(255,255,255,.7)'; ecx.lineWidth = Math.max(1.5, CW / 480);
    ecx.shadowColor = 'rgba(0,0,0,.35)'; ecx.shadowBlur = 3;
    for (const f of [1 / 3, 2 / 3]) { ecx.beginPath(); ecx.moveTo(CW * f, 0); ecx.lineTo(CW * f, CH); ecx.moveTo(0, CH * f); ecx.lineTo(CW, CH * f); ecx.stroke(); }
    ecx.restore();
  }
  if (pe.compare) {
    ecx.save(); ecx.font = `700 ${Math.round(CW / 30)}px "M PLUS Rounded 1c", sans-serif`;
    const t = 'Original', w = ecx.measureText(t).width + CW / 30;
    ecx.fillStyle = 'rgba(0,0,0,.45)'; roundRect(ecx, CW / 40, CW / 40, w, CW / 18, CW / 36); ecx.fill();
    ecx.fillStyle = '#fff'; ecx.textBaseline = 'middle'; ecx.fillText(t, CW / 40 + CW / 60, CW / 40 + CW / 36); ecx.restore();
  }
}
function refresh() {            // rebuild the current photo after a change, at most once a frame
  if (pe.queued) return;
  pe.queued = true;
  requestAnimationFrame(() => { renderEdit(curPh()); drawEditView(); });
}
function editThumb(i) {
  const c = $$('#edit-thumbs canvas')[i]; if (!c) return;
  c.getContext('2d').drawImage(state.photos[i].base, 0, 0, c.width, c.height);
}
function filterTiles() {
  const ph = curPh(), tw = 150, th = Math.round(tw * CH / CW);
  const src = mk(tw, th); drawEdited(ph, src.getContext('2d'), tw, th, true);
  $('#filter-grid').innerHTML = FILTERS.map(f => `<button type="button" data-f="${f.id}"><canvas width="${tw}" height="${th}"></canvas><span>${f.name}</span></button>`).join('');
  $$('#filter-grid button').forEach(b => {
    const c = b.querySelector('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0);
    if (b.dataset.f !== 'none') applyLook(x, tw, th, buildLook({ ...freshEdit(), filter: b.dataset.f }));
    b.onclick = () => { ph.edit.filter = b.dataset.f; if (ph.edit.amt < 10) ph.edit.amt = 100; syncEditUI(); refresh(); setTimeout(() => editThumb(pe.idx), 30); sfx.tick(); };
  });
  syncEditUI();
}
function syncEditUI() {
  const e = curPh().edit;
  $$('#filter-grid button').forEach(b => b.classList.toggle('active', b.dataset.f === e.filter));
  $('#flt-amt').value = e.amt; $('#flt-amt').disabled = e.filter === 'none';
  $('#flt-amt-val').textContent = e.filter === 'none' ? '' : e.amt;
  ADJUST.forEach(a => { $(`#adj-${a.k}`).value = e[a.k]; $(`#adj-${a.k}-val`).textContent = e[a.k] > 0 ? '+' + e[a.k] : e[a.k]; });
  $('#crop-zoom').value = e.zoom;
}
function selectEditPhoto(i) {
  pe.idx = i;
  $$('#edit-thumbs canvas').forEach((c, j) => c.classList.toggle('active', j === i));
  filterTiles(); drawEditView();
}
function setEditTab(t) {
  pe.tab = t;
  $$('#screen-edit .tool-tabs button').forEach(b => b.classList.toggle('active', b.dataset.etab === t));
  $$('#screen-edit .tab-body').forEach(b => b.classList.toggle('active', b.id === 'etab-' + t));
  ecv.classList.toggle('move', t === 'crop');
  editHint(); drawEditView();
}
function enterEdit() {
  ecv.width = CW; ecv.height = CH;
  const th = $('#edit-thumbs'); th.innerHTML = '';
  state.photos.forEach((ph, i) => {
    const c = mk(192, Math.round(192 * CH / CW));
    c.onclick = () => { selectEditPhoto(i); sfx.tick(); };
    th.appendChild(c);
    const n = document.createElement('div'); n.className = 'num'; n.textContent = `♡ ${i + 1}`; th.appendChild(n);
  });
  state.photos.forEach((_, i) => editThumb(i));
  $('#btn-edit-all').classList.toggle('hidden', state.photos.length < 2);
  $('#btn-adj-all').classList.toggle('hidden', state.photos.length < 2);
  setEditTab('filter');
  selectEditPhoto(0);
  show('screen-edit');
  music.start();
}

/* sliders */
$('#adjust-list').innerHTML = ADJUST.map(a => `
  <label class="adj"><span class="adj-name">${a.icon} ${a.label}</span><b id="adj-${a.k}-val">0</b>
  <input type="range" id="adj-${a.k}" min="-100" max="100" step="1" value="0"></label>`).join('');
ADJUST.forEach(a => {
  const s = $(`#adj-${a.k}`);
  s.addEventListener('input', () => { curPh().edit[a.k] = +s.value; $(`#adj-${a.k}-val`).textContent = s.value > 0 ? '+' + s.value : s.value; refresh(); });
  s.addEventListener('change', () => setTimeout(() => editThumb(pe.idx), 30));
  s.addEventListener('dblclick', () => { curPh().edit[a.k] = 0; syncEditUI(); refresh(); setTimeout(() => editThumb(pe.idx), 30); });
});
$('#flt-amt').addEventListener('input', e => { curPh().edit.amt = +e.target.value; $('#flt-amt-val').textContent = e.target.value; refresh(); });
$('#flt-amt').addEventListener('change', () => setTimeout(() => editThumb(pe.idx), 30));
$('#crop-zoom').addEventListener('input', e => { const ph = curPh(); ph.edit.zoom = +e.target.value; clampCentre(ph); refresh(); });
$('#crop-zoom').addEventListener('change', () => setTimeout(() => editThumb(pe.idx), 30));
$('#btn-crop-reset').onclick = () => { const e = curPh().edit; e.zoom = 1; e.cx = 0.5; e.cy = 0.5; syncEditUI(); refresh(); setTimeout(() => editThumb(pe.idx), 30); sfx.tick(); };
$('#btn-adj-reset').onclick = () => { const e = curPh().edit; ADJUST.forEach(a => { e[a.k] = 0; }); syncEditUI(); refresh(); setTimeout(() => editThumb(pe.idx), 30); sfx.tick(); };
function lookToAll() {
  const src = curPh().edit, keys = ['filter', 'amt', ...ADJUST.map(a => a.k)];
  state.photos.forEach((ph, i) => { if (i === pe.idx) return; keys.forEach(k => { ph.edit[k] = src[k]; }); renderEdit(ph); editThumb(i); });
  toast('Same look on all photos ✨'); sfx.tick();
}
$('#btn-edit-all').onclick = lookToAll;
$('#btn-adj-all').onclick = lookToAll;
$$('#screen-edit .tool-tabs button').forEach(b => b.onclick = () => { setEditTab(b.dataset.etab); sfx.tick(); });

/* compare: hold the eye button, or hold the photo outside crop mode */
const cmpOn = () => { pe.compare = true; drawEditView(); }, cmpOff = () => { if (pe.compare) { pe.compare = false; drawEditView(); } };
const eye = $('#btn-compare');
eye.addEventListener('pointerdown', e => { e.preventDefault(); cmpOn(); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => eye.addEventListener(t, cmpOff));

/* dragging and pinching the photo to crop */
function canvasScale() { const b = ecv.getBoundingClientRect(); return b.width ? CW / b.width : 1; }
ecv.addEventListener('pointerdown', e => {
  e.preventDefault(); ecv.setPointerCapture(e.pointerId);
  pe.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pe.tab !== 'crop') { cmpOn(); return; }
  const ph = curPh();
  if (pe.pts.size === 2) {
    const [a, b] = [...pe.pts.values()];
    pe.drag = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y), z0: ph.edit.zoom };
  } else pe.drag = { x: e.clientX, y: e.clientY, cx: ph.edit.cx, cy: ph.edit.cy };
});
ecv.addEventListener('pointermove', e => {
  if (!pe.pts.has(e.pointerId)) return;
  pe.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const ph = curPh(), d = pe.drag; if (!d || pe.tab !== 'crop') return;
  if (d.pinch && pe.pts.size >= 2) {
    const [a, b] = [...pe.pts.values()];
    ph.edit.zoom = Math.min(3, Math.max(1, d.z0 * Math.hypot(a.x - b.x, a.y - b.y) / d.d0));
    $('#crop-zoom').value = ph.edit.zoom;
  } else if (!d.pinch) {
    const c = cropRect(ph), k = canvasScale() * c.w / CW;     // screen px → raw px
    ph.edit.cx = d.cx - (e.clientX - d.x) * k / ph.raw.width;
    ph.edit.cy = d.cy - (e.clientY - d.y) * k / ph.raw.height;
  }
  clampCentre(ph); refresh();
});
function editUp(e) {
  pe.pts.delete(e.pointerId);
  if (pe.tab !== 'crop') { if (!pe.pts.size) cmpOff(); return; }
  if (pe.drag) { pe.drag = null; setTimeout(() => editThumb(pe.idx), 30); }
  if (pe.pts.size === 1) { const [p] = pe.pts.values(), ph = curPh(); pe.drag = { x: p.x, y: p.y, cx: ph.edit.cx, cy: ph.edit.cy }; }
}
['pointerup', 'pointercancel'].forEach(t => ecv.addEventListener(t, editUp));
ecv.addEventListener('wheel', e => {
  if (pe.tab !== 'crop') return;
  e.preventDefault();
  const ph = curPh(); ph.edit.zoom = Math.min(3, Math.max(1, ph.edit.zoom * Math.exp(-e.deltaY / 400)));
  $('#crop-zoom').value = ph.edit.zoom; clampCentre(ph); refresh();
}, { passive: false });

$('#btn-edit-next').onclick = () => { music.stop(); enterDecorate(); };

/* ============================================================
   Instagram-ready video of the decorated photos (no frame), made on this device.
   9:16, 1080×1920, H.264 MP4, so it posts straight to Reels / Stories and
   AirDrops into the Photos app as a video. Falls back to a GIF if the
   browser can't make video.
   ============================================================ */
const VID = { w: 1080, h: 1920, fps: 30, hold: 1.1, fade: 0.18, minLen: 7 };

/* separable box blur, in place (3 passes ≈ gaussian); same result in every browser */
function boxBlur(d, w, h, r) {
  const tmp = new Float32Array(Math.max(w, h) * 4), n = r * 2 + 1;
  const pass = (len, count, idx) => {
    for (let line = 0; line < count; line++) {
      for (let i = 0; i < len; i++) { const o = idx(line, i); tmp[i * 4] = d[o]; tmp[i * 4 + 1] = d[o + 1]; tmp[i * 4 + 2] = d[o + 2]; }
      let sr = 0, sg = 0, sb = 0;
      for (let i = -r; i <= r; i++) { const q = Math.min(len - 1, Math.max(0, i)) * 4; sr += tmp[q]; sg += tmp[q + 1]; sb += tmp[q + 2]; }
      for (let i = 0; i < len; i++) {
        const o = idx(line, i); d[o] = sr / n; d[o + 1] = sg / n; d[o + 2] = sb / n;
        const add = Math.min(len - 1, i + r + 1) * 4, sub = Math.max(0, i - r) * 4;
        sr += tmp[add] - tmp[sub]; sg += tmp[add + 1] - tmp[sub + 1]; sb += tmp[add + 2] - tmp[sub + 2];
      }
    }
  };
  pass(w, h, (y, x) => (y * w + x) * 4);
  pass(h, w, (x, y) => (y * w + x) * 4);
}

/* one finished 9:16 card per photo: soft blurred backdrop + the photo, centred */
function videoCard(src) {
  const { w, h } = VID, c = mk(w, h), x = c.getContext('2d');
  // backdrop: cover-scale the photo, blur it cheaply by shrinking + enlarging (works in Safari)
  const sw = src.width, sh = src.height, bw = 270, bh = 480;
  const t = mk(bw, bh), tx = t.getContext('2d', { willReadFrequently: true }), k = Math.max(bw / sw, bh / sh);
  tx.imageSmoothingQuality = 'high'; tx.drawImage(src, (bw - sw * k) / 2, (bh - sh * k) / 2, sw * k, sh * k);
  const img = tx.getImageData(0, 0, bw, bh); boxBlur(img.data, bw, bh, 14); boxBlur(img.data, bw, bh, 14); boxBlur(img.data, bw, bh, 14);
  tx.putImageData(img, 0, 0);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(t, 20, 20, bw - 40, bh - 40, 0, 0, w, h);   // trim the soft edges
  x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(0, 0, w, h);
  // the photo itself, fitted with breathing room, rounded corners and a soft shadow
  const pad = 70, f = Math.min((w - pad * 2) / sw, (h - 360) / sh);
  const pw = Math.round(sw * f), phh = Math.round(sh * f), px = (w - pw) / 2, py = (h - phh) / 2;
  const r = 34;
  x.save(); x.shadowColor = 'rgba(60,20,30,.35)'; x.shadowBlur = 50; x.shadowOffsetY = 16;
  x.beginPath(); x.roundRect(px - 14, py - 14, pw + 28, phh + 28, r + 10); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.save(); x.beginPath(); x.roundRect(px, py, pw, phh, r); x.clip(); x.drawImage(src, px, py, pw, phh); x.restore();
  return c;
}

/* frame-by-frame plan: hold each photo, quick crossfade to the next, loop the set
   until the clip is long enough for a Reel (and ends back on the first photo so it loops cleanly) */
function videoPlan(n) {
  const per = VID.hold, rounds = Math.max(1, Math.ceil(VID.minLen / (per * n)));
  const total = Math.round(per * n * rounds * VID.fps), fadeF = Math.round(VID.fade * VID.fps), perF = Math.round(per * VID.fps);
  return { total, at(f) {
    const slot = Math.floor(f / perF), into = f - slot * perF, a = slot % n, b = (slot + 1) % n;
    const mix = into >= perF - fadeF ? (into - (perF - fadeF) + 1) / (fadeF + 1) : 0;
    return { a, b, mix };
  } };
}
function paintFrame(x, cards, { a, b, mix }) {
  x.globalAlpha = 1; x.drawImage(cards[a], 0, 0);
  if (mix > 0) { x.globalAlpha = mix * mix * (3 - 2 * mix); x.drawImage(cards[b], 0, 0); x.globalAlpha = 1; }
}

let muxLib = null;
async function h264Config() {
  if (!window.VideoEncoder) return null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const cfg = { codec, width: VID.w, height: VID.h, bitrate: 8_000_000, framerate: VID.fps, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch (e) { }
  }
  return null;
}

/* fast path: WebCodecs H.264 + MP4 muxer (Safari 16.4+, Chrome, Edge). Faster than real time. */
async function videoWebCodecs(cards, cfg, onProgress) {
  muxLib = muxLib || await import('./vendor/mp4-muxer/mp4-muxer.mjs');
  const { Muxer, ArrayBufferTarget } = muxLib;
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: VID.w, height: VID.h, frameRate: VID.fps }, fastStart: 'in-memory' });
  let fail = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { fail = e; } });
  enc.configure(cfg);
  const plan = videoPlan(cards.length), c = mk(VID.w, VID.h), x = c.getContext('2d');
  const us = 1e6 / VID.fps;
  for (let f = 0; f < plan.total; f++) {
    if (fail) throw fail;
    paintFrame(x, cards, plan.at(f));
    const vf = new VideoFrame(c, { timestamp: Math.round(f * us), duration: Math.round(us) });
    enc.encode(vf, { keyFrame: f % VID.fps === 0 }); vf.close();
    if (enc.encodeQueueSize > 8) await new Promise(r => enc.addEventListener('dequeue', r, { once: true }));
    if (f % 15 === 0) { onProgress?.(f / plan.total); await sleep(0); }
  }
  await enc.flush(); enc.close();
  if (fail) throw fail;
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}

/* backup path: record the canvas in real time with MediaRecorder, only if it writes MP4 */
async function videoRecorder(cards, onProgress) {
  const type = ['video/mp4;codecs=avc1', 'video/mp4'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
  if (!type || !HTMLCanvasElement.prototype.captureStream) return null;
  const plan = videoPlan(cards.length), c = mk(VID.w, VID.h), x = c.getContext('2d');
  paintFrame(x, cards, plan.at(0));
  const stream = c.captureStream(VID.fps), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  rec.start(250);
  const t0 = performance.now(), ms = plan.total / VID.fps * 1000;
  await new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0;
      if (el >= ms) return res();
      paintFrame(x, cards, plan.at(Math.min(plan.total - 1, Math.floor(el / 1000 * VID.fps))));
      onProgress?.(el / ms); requestAnimationFrame(tick);
    };
    tick();
  });
  rec.stop(); stream.getTracks().forEach(t => t.stop()); await done;
  return new Blob(parts, { type: 'video/mp4' });
}

/* returns { blob, ext, kind } — an MP4 whenever the device can, otherwise a GIF */
async function makeClip(canvases, onProgress) {
  const cards = canvases.map(videoCard);
  try {
    const cfg = await h264Config();
    if (cfg) return { blob: await videoWebCodecs(cards, cfg, onProgress), ext: 'mp4', kind: 'video' };
  } catch (e) { console.warn('WebCodecs video failed, trying the recorder', e); }
  try {
    const b = await videoRecorder(cards, onProgress);
    if (b && b.size) return { blob: b, ext: 'mp4', kind: 'video' };
  } catch (e) { console.warn('Recorder video failed, making a GIF', e); }
  return { blob: await makeGif(canvases), ext: 'gif', kind: 'gif' };
}
window.makeClip = makeClip;

/* GIF fallback for browsers without any MP4 encoder */
let gifLib = null;
async function makeGif(canvases) {
  gifLib = gifLib || await import('./vendor/gifenc/gifenc.esm.js');
  const { GIFEncoder, quantize, applyPalette } = gifLib;
  const k = Math.min(1, 640 / Math.max(CW, CH)), w = Math.round(CW * k), h = Math.round(CH * k);
  const gif = GIFEncoder(), c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  for (const src of canvases) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    const data = x.getImageData(0, 0, w, h).data;
    const palette = quantize(data, 256), index = applyPalette(data, palette);
    gif.writeFrame(index, w, h, { palette, delay: 750, repeat: 0 });
    await sleep(0);                      // let the page breathe between frames
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
window.makeGif = makeGif;
