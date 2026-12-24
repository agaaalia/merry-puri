/* ✨ Decorate for me
   Builds purikura-style compositions from a short description: string lights,
   hanging garlands, sticker rows, tilted Japanese captions, snow halos, neon
   doodles, and hats / ears / blush placed on real faces.

   Faces are found on this device with MediaPipe's face detector (files in
   vendor/mediapipe). Photos never leave the browser. If the detector can't
   load, Magic still works, it just keeps clear of the middle of the photo. */

/* ---------------- on-device face detection ---------------- */
let faceDetector = null, faceLoading = null;
function loadFaces() {
  if (faceDetector) return Promise.resolve(faceDetector);
  if (!faceLoading) {
    faceLoading = (async () => {
      const base = new URL('vendor/mediapipe', location.href).href;
      const { FilesetResolver, FaceDetector } = await import('./vendor/mediapipe/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(base);
      faceDetector = await FaceDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: base + '/face.tflite', delegate: 'CPU' },
        runningMode: 'IMAGE', minDetectionConfidence: 0.45,
      });
      return faceDetector;
    })().catch(err => { faceLoading = null; throw err; });
  }
  return faceLoading;
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

function findFaces(ph) {
  if (ph.faces) return ph.faces;
  if (!faceDetector) return [];
  let res;
  try { res = faceDetector.detect(ph.base); } catch (e) { console.warn(e); return []; }
  const W = ph.base.width, H = ph.base.height;
  ph.faces = res.detections
    .map(d => {
      const b = d.boundingBox, k = (d.keypoints || []).map(p => ({ x: p.x * W, y: p.y * H }));
      const eyes = k.length >= 2 ? [k[0], k[1]].sort((a, c) => a.x - c.x) : null;
      const tilt = eyes ? Math.atan2(eyes[1].y - eyes[0].y, eyes[1].x - eyes[0].x) : 0;
      const c = eyes ? { x: (eyes[0].x + eyes[1].x) / 2, y: (eyes[0].y + eyes[1].y) / 2 } : { x: b.originX + b.width / 2, y: b.originY + b.height * 0.4 };
      return { x: b.originX, y: b.originY, w: Math.min(b.width, H * 0.3), h: Math.min(b.height, H * 0.3), realW: b.width, score: d.categories?.[0]?.score || 0, tilt: Math.max(-0.6, Math.min(0.6, tilt)), c, nose: k[2] || null };
    })
    .filter(f => f.w > H * 0.07 && f.score > 0.45)
    .sort((a, b) => b.w - a.w).slice(0, 4);
  return ph.faces;
}
window.magicWarmup = () => {
  setTimeout(() => {
    loadFaces().then(() => {
      const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
      state.photos.forEach(ph => idle(() => findFaces(ph)));
    }).catch(() => { });
  }, 2500);
};

/* ---------------- moods: what goes into each look ---------------- */
const MOODS = [
  { id: 'kawaii', kw: ['kawaii', 'cute', 'pink', 'girly', 'pastel', 'adorable', 'purikura', 'kitty', 'bunny', 'sweet', 'bestie', 'besties', 'friends'],
    hats: ['catears', 'bunnyears', 'tiara', 'catears'], doodle: ['catEars', 'blushHatch', 'whiskers', 'hearts'],
    stick: ['bowpink', 'heart', 'sakura', 'bowlilac', 'star', 'shortcake'], row: ['neko', 'shiba', 'panda', 'penguin', 'onigiri', 'dango'],
    hang: ['bowpink', 'heart', 'star', 'shortcake', 'bowlilac', 'candy'], corner: ['neko', 'shiba', 'panda', 'polarbear'],
    bubble: ['chu', 'kawaii', 'kirakira'], words: ['Kawaii♡', 'Besties ♡', 'In my\nfestive era', 'Very demure,\nvery festive', 'Merry Xmas!'],
    jp: ['メリクリ☆', 'かわいい♡', 'さいこう!', 'キラキラ☆'], font: ['gal', 'pop'], color: ['#ff5fa2', '#9b5de5', '#3b5bdb'],
    pen: ['#ff5fa2', '#ff8fc8', '#b98cff'], garland: 'rainbow', halo: 'hearts', bulbs: ['#ff8fc1', '#ffd1e6', '#c9a7ff', '#9fe3ff', '#fff3a6'] },
  { id: 'snow', kw: ['snow', 'winter', 'frost', 'cold', 'ice', 'icy', 'blizzard', 'wonderland', 'white christmas', 'frozen'],
    hats: ['hat', 'elfhat', 'hat'], doodle: ['halo', 'sparkMarks'],
    stick: ['snowflake', 'snowman', 'snowglobe', 'mitten', 'snowflake'], row: ['penguin', 'polarbear', 'snowman', 'penguin', 'snowglobe'],
    hang: ['snowflake', 'mitten', 'stocking', 'ornament', 'star'], corner: ['polarbear', 'snowman', 'penguin'],
    bubble: ['kirakira'], words: ['Let it snow!', 'Snow much fun', 'Walking in a\nwinter wonderland', "Baby it's\ncold outside", 'Xmas szn ❄'],
    jp: ['ゆき☆', 'メリクリ☆', 'さむい!'], font: ['festive', 'pop'], color: ['#3b5bdb', '#4fc3f7'],
    pen: ['#9fd8ff', '#7aa7ff', '#bfe9ff'], garland: 'neon', halo: 'snow', bulbs: ['#9fe3ff', '#ffffff', '#c9d8ff', '#7aa7ff'] },
  { id: 'santa', mail: true, kw: ['santa', 'claus', 'ho ho', 'elf', 'elves', 'north pole', 'sleigh', 'naughty', 'nice', 'list'],
    hats: ['hat', 'hat', 'elfhat'], doodle: ['horns', 'halo', 'sparkMarks'],
    stick: ['santa', 'present', 'bells', 'candy', 'stocking'], row: ['present', 'santa', 'reindeer', 'candy', 'bells', 'cookie'],
    hang: ['stocking', 'candy', 'ornament', 'bells', 'present', 'star'], corner: ['santa', 'present', 'reindeer'],
    bubble: ['chu'], words: ["Santa's\nfavourite", "I'm on Santa's\nnice list ✓", "I'm on Santa's\nnaughty list", 'HO HO HO', 'SANTA!\nI know him!', 'Dear Santa...'],
    jp: ['メリクリ☆', 'サンタさん♡'], font: ['pop', 'festive'], color: ['#e8394d', '#1f9d55'],
    pen: ['#ff4d5e', '#3ddc97', '#ffd93d'], garland: 'neon', halo: 'stars', bulbs: ['#ff5f6d', '#ffd93d', '#3ddc97', '#4fc3f7', '#ff9f43'] },
  { id: 'reindeer', kw: ['reindeer', 'rudolph', 'deer', 'antler'],
    hats: ['antlers'], doodle: ['antlersDoodle', 'redNose'],
    stick: ['reindeer', 'star', 'snowflake', 'bells'], row: ['reindeer', 'reindeer', 'star', 'present'],
    hang: ['bells', 'star', 'ornament', 'candy'], corner: ['reindeer', 'santa'],
    bubble: ['kirakira'], words: ['Oh deer!', 'Rudolph Crew', "Rockin' around\nthe tree", 'Jingle Bell Rock'],
    jp: ['メリクリ☆', 'トナカイ♡'], font: ['festive', 'pop'], color: ['#a0582a', '#e8394d'],
    pen: ['#c98a5a', '#ff4d5e', '#ffd93d'], garland: 'neon', halo: 'stars', bulbs: ['#ff5f6d', '#ffd93d', '#ff9f43'] },
  { id: 'cozy', mail: true, kw: ['cozy', 'cosy', 'warm', 'cocoa', 'hot chocolate', 'fireplace', 'home', 'hygge', 'blanket', 'candle', 'sweater', 'pajama', 'pyjama'],
    hats: ['hat', 'elfhat'], doodle: ['blushHatch', 'sparkMarks', 'hearts'],
    stick: ['cocoa', 'candle', 'cookie', 'stocking', 'mitten'], row: ['cocoa', 'cookie', 'candle', 'mitten', 'stocking'],
    hang: ['stocking', 'mitten', 'cookie', 'star', 'ornament'], corner: ['cocoa', 'cookie', 'candle'],
    bubble: ['chu'], words: ['Cozy szn', 'Home for Xmas', 'Most wonderful\ntime of the year', 'Silent night ✦', 'Family ♡'],
    jp: ['ぬくぬく♡', 'メリクリ☆'], font: ['script', 'serif'], color: ['#8d5a3b', '#e8394d'],
    pen: ['#ffb36b', '#ffd93d', '#ff8f8f'], garland: 'glitter', halo: 'stars', bulbs: ['#ffd27a', '#ffb36b', '#fff3a6'] },
  { id: 'sparkle', kw: ['sparkl', 'glitter', 'shiny', 'shine', 'bling', 'glam', 'glow', 'kira', 'magic', 'twinkl', 'bright', 'star', 'elegant', 'classy', 'gold', 'luxe', 'fancy', 'chic'],
    hats: ['tiara', 'tiara', 'hat'], doodle: ['crown', 'sparkMarks', 'halo'],
    stick: ['sparkle', 'star', 'bells', 'ornament', 'wreath'], row: ['star', 'sparkle', 'ornament', 'bells', 'star'],
    hang: ['ornament', 'star', 'bells', 'sparkle'], corner: ['wreath', 'bells', 'ornament'],
    bubble: ['kirakira'], words: ['Merry\n& Bright', 'Main character\nenergy ✦', 'Joy ✦', 'Believe ✦', "Season's\nGreetings"],
    jp: ['キラキラ☆', 'メリクリ☆'], font: ['serif', 'script'], color: ['#f0a818', '#b8862f', '#9b5de5'],
    pen: ['#ffd93d', '#fff3a6', '#ffffff'], garland: 'glitter', halo: 'stars', bulbs: ['#fff3a6', '#ffd93d', '#ffffff'] },
  { id: 'sweets', kw: ['treat', 'food', 'cake', 'cookie', 'candy', 'dessert', 'snack', 'yum', 'gingerbread', 'sugar', 'baking'],
    hats: ['hat', 'bowpink'], doodle: ['blushHatch', 'hearts'],
    stick: ['shortcake', 'cookie', 'candy', 'ginger', 'dango'], row: ['ginger', 'cookie', 'candy', 'shortcake', 'dango', 'onigiri'],
    hang: ['candy', 'ginger', 'cookie', 'star', 'heart'], corner: ['ginger', 'shortcake', 'cookie'],
    bubble: ['chu', 'kawaii'], words: ['Cookies\nfor Santa', 'Sweet Xmas', 'Sugar rush!'],
    jp: ['おいしい♡', 'メリクリ☆'], font: ['pop', 'gal'], color: ['#e8394d', '#8d5a3b'],
    pen: ['#ff5fa2', '#ff9f43', '#3ddc97'], garland: 'rainbow', halo: 'hearts', bulbs: ['#ff5f6d', '#ffffff', '#3ddc97', '#ff8fc1'] },
  { id: 'animals', kw: ['animal', 'pet', 'puppy', 'dog', 'cat', 'panda', 'penguin', 'bear', 'shiba', 'zoo'],
    hats: ['catears', 'bunnyears', 'antlers'], doodle: ['whiskers', 'catEars'],
    stick: ['shiba', 'neko', 'panda', 'penguin', 'polarbear'], row: ['neko', 'shiba', 'panda', 'penguin', 'polarbear'],
    hang: ['heart', 'star', 'bowpink', 'candy'], corner: ['polarbear', 'panda', 'shiba', 'neko'],
    bubble: ['chu', 'kawaii'], words: ['Furry Xmas', 'Paw-some!', 'Besties ♡'],
    jp: ['にゃん♡', 'わん!', 'かわいい♡'], font: ['pop', 'gal'], color: ['#8d5a3b', '#ff5fa2'],
    pen: ['#ff8fc8', '#ffd93d', '#9fe3ff'], garland: 'rainbow', halo: 'hearts', bulbs: ['#ff8fc1', '#ffd93d', '#9fe3ff'] },
  { id: 'love', kw: ['love', 'heart', 'couple', 'romantic', 'family', 'together', 'hug', 'kiss', 'mistletoe'],
    hats: ['tiara', 'bowpink', 'hat'], doodle: ['hearts', 'blushHatch', 'halo'],
    stick: ['heart', 'mistletoe', 'bowpink', 'heart', 'sakura'], row: ['heart', 'heart', 'mistletoe', 'bowpink'],
    hang: ['heart', 'bowpink', 'star', 'heart'], corner: ['mistletoe', 'heart'],
    bubble: ['chu'], words: ['Family ♡', 'Under the\nmistletoe', 'All I want\nfor Xmas is you', 'Mistletoe ♡', 'Peace & Love'],
    jp: ['だいすき♡', 'ラブ♡'], font: ['script', 'gal'], color: ['#e8394d', '#ff5fa2'],
    pen: ['#ff4f8b', '#ff8fc8', '#ffffff'], garland: 'neon', halo: 'hearts', bulbs: ['#ff4f8b', '#ff8fc8', '#ffffff'] },
  { id: 'silly', kw: ['silly', 'funny', 'goofy', 'crazy', 'fun', 'party', 'lol', 'chaos', 'wild', 'meme', 'pop', 'song', 'songs', 'music', 'mariah', 'taylor', 'grinch'],
    hats: ['heartglasses', 'antlers', 'bunnyears', 'hat'], doodle: ['horns', 'whiskers', 'sparkMarks', 'crown'],
    stick: ['heartglasses', 'candy', 'present', 'star', 'sparkle'], row: ['present', 'candy', 'star', 'cookie', 'ginger'],
    hang: ['candy', 'present', 'star', 'stocking', 'ornament'], corner: ['present', 'ginger', 'snowman'],
    bubble: ['chu', 'kirakira', 'kawaii'], words: ["It's tiiime ❄", 'Merry Rizzmas', 'Ho ho hold up', 'Merry Swiftmas', 'Grinch mode: OFF', 'Slay bells\nringing'],
    jp: ['さいこう!', 'ウケる!', 'メリクリ☆'], font: ['pop', 'festive'], color: ['#9b5de5', '#3b5bdb', '#e8394d'],
    pen: ['#3ddc97', '#ffd93d', '#ff5fa2', '#4fc3f7'], garland: 'rainbow', halo: 'stars', bulbs: ['#ff5f6d', '#ffd93d', '#3ddc97', '#4fc3f7', '#ff8fc1'] },
  { id: 'family', kw: ['family', 'fam', 'brother', 'brothers', 'sister', 'sisters', 'sibling', 'siblings', 'mom', 'mum', 'dad', 'parents', 'grandma', 'grandpa', 'granny', 'cousin', 'cousins', 'kids'],
    hats: ['hat', 'elfhat', 'antlers', 'hat'], doodle: ['hearts', 'halo', 'sparkMarks'], mail: true,
    stick: ['heart', 'present', 'tree', 'i_love', 'p_wreath'], row: ['present', 'heart', 'tree', 'stocking', 'cookie'],
    hang: ['stocking', 'heart', 'ornament', 'star', 'candy'], corner: ['p_wreath', 'present', 'i_love', 'tree'],
    bubble: ['chu'], words: ['Family ♡', 'Brother\n& Sister', 'Siblings ♡', 'Christmas\nwith the fam', 'Home for\nChristmas', 'Family is\neverything', 'Merry Christmas\nfrom our family', 'Together ♡'],
    jp: ['かぞく♡', 'メリクリ☆', 'だいすき♡'], font: ['script', 'pop', 'serif'], color: ['#e8394d', '#1f9d55', '#3b5bdb'],
    pen: ['#ff4d5e', '#ffd93d', '#ffffff'], garland: 'glitter', halo: 'hearts', bulbs: ['#ff5f6d', '#ffd93d', '#3ddc97', '#ffffff'] },
  { id: 'vintage', kw: ['vintage', 'retro', 'postage', 'post', 'mail', 'letter', 'stamp', 'stamps', 'postcard', 'nostalgic', 'old school', 'antique'],
    hats: ['hat', 'elfhat'], doodle: ['sparkMarks', 'halo'], mail: true,
    stick: ['p_tree', 'p_santa', 'p_reindeer', 'p_snowman', 'p_candle', 'i_seal'], row: ['p_tree', 'p_santa', 'p_reindeer', 'p_snowman', 'p_wreath', 'p_candle'],
    hang: ['ornament', 'bells', 'star', 'candy'], corner: ['p_santa', 'p_tree', 'p_reindeer', 'p_snowman', 'i_seal', 'i_approved'],
    bubble: [], words: ["Season's\nGreetings", 'Merry Christmas\nfrom our family', 'Joyeux Noël', 'Peace & Love', 'Home for\nChristmas', 'Silent night ✦'],
    jp: ['メリークリスマス'], font: ['serif', 'script'], color: ['#a8323a', '#2f5d46', '#27416a'],
    pen: ['#e8c27a', '#ffffff', '#d98b8b'], garland: 'glitter', halo: 'stars', bulbs: ['#ffd27a', '#fff3a6', '#ffb36b'] },
  { id: 'classic', mail: true, kw: ['tree', 'present', 'gift', 'ornament', 'wreath', 'festive', 'traditional', 'red', 'green', 'holly', 'jolly', 'christmas', 'xmas', 'merry'],
    hats: ['hat', 'elfhat', 'antlers'], doodle: ['sparkMarks', 'halo', 'redNose'],
    stick: ['tree', 'present', 'ornament', 'wreath', 'holly', 'bells', 'candy'], row: ['ornament', 'present', 'tree', 'bells', 'candy', 'stocking'],
    hang: ['ornament', 'stocking', 'candy', 'bells', 'star'], corner: ['tree', 'present', 'wreath'],
    bubble: ['kirakira', 'chu'], words: ['Merry Xmas!', 'Holly Jolly', 'Fa la la la la', 'HO HO HO', "'Tis the season", 'Deck the halls'],
    jp: ['メリクリ☆', 'メリークリスマス'], font: ['festive', 'pop'], color: ['#e8394d', '#1f9d55'],
    pen: ['#ff4d5e', '#3ddc97', '#ffd93d'], garland: 'neon', halo: 'stars', bulbs: ['#ff5f6d', '#ffd93d', '#3ddc97', '#4fc3f7'] },
];
const MOOD = Object.fromEntries(MOODS.map(m => [m.id, m]));
const MAGIC_COLORS = { pink: '#ff5fa2', red: '#e8394d', gold: '#f0a818', green: '#1f9d55', blue: '#3b5bdb', purple: '#9b5de5', white: '#ffffff', brown: '#8d5a3b' };

function magicPlan(prompt, r) {
  const t = ' ' + prompt.toLowerCase() + ' ';
  const hit = k => new RegExp('(^|[^a-z])' + k.replace(/ /g, '\\s+')).test(t);
  let moods = MOODS.map(m => ({ m, score: m.kw.filter(hit).length })).filter(x => x.score).sort((a, b) => b.score - a.score).map(x => x.m);
  const surprise = !moods.length;
  if (surprise) { // a different mix every press
    const pool = MOODS.filter(m => m.id !== 'classic');
    moods = [pool[Math.floor(r() * pool.length)], MOOD.classic];
  }
  const quoted = prompt.match(/["“”]([^"“”]{1,40})["“”]/);
  return {
    moods, main: moods[0], surprise,
    caption: quoted ? quoted[1] : null,
    noText: /\bno (text|words|caption)/.test(t),
    color: Object.entries(MAGIC_COLORS).find(([k]) => hit(k + '\\b'))?.[1] || null,
  };
}

/* ---------------- the builder: places things and keeps track of space ---------------- */
function Builder(ph, plan, r, idx) {
  const f = CH / 960, faces = findFaces(ph);
  const items = [], strokes = [], taken = [];
  const pick = a => a[Math.floor(r() * a.length)];
  const mix = key => { const m = r() < 0.7 ? plan.main : pick(plan.moods); return m[key]?.length ? m[key] : (plan.main[key] || []); };
  const used = new Set();
  const fresh = pool => { for (let k = 0; k < 10; k++) { const v = pick(pool); if (!used.has(v)) { used.add(v); return v; } } return pick(pool); };
  // keep-out boxes: each face plus room above it for hats
  const faceBoxes = faces.map(fc => { const w = fc.realW || fc.w; return { x: fc.c.x - w * 0.65, y: fc.c.y - w * 1.0, w: w * 1.3, h: w * 1.75 }; });
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const cost = box => [...faceBoxes, ...taken].reduce((s, b) => s + overlap(box, b), 0) / (box.w * box.h);
  const boxOf = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h });

  const B = {
    f, faces, r, pick, mix, fresh, idx, items, strokes,
    sticker(id, x, y, px, rot = (r() - 0.5) * 0.5, keep = true) {
      if (!STICKERS[id]) return null;
      if (/^[pi]_/.test(id)) { px = Math.min(px * 1.7, CH * 0.4); rot *= 0.6; } // postage & ink stamps need room to be read
      const it = { kind: 'img', id, x, y, r: rot, magic: true };
      const sz = itemSize(it); it.s = px / Math.max(sz.w, sz.h);
      items.push(it); if (keep) taken.push(boxOf(x, y, sz.w * it.s, sz.h * it.s));
      return it;
    },
    text(text, x, y, maxW, opts = {}) {
      const it = { kind: 'text', text, color: opts.color || plan.color || pick(plan.main.color), size: 72, font: opts.font || pick(plan.main.font), x, y, r: opts.rot ?? (r() - 0.5) * 0.16, magic: true };
      if (opts.outline) it.outline = opts.outline;
      const sz = itemSize(it); it.s = Math.min(opts.maxS || 1.5, maxW / sz.w);
      const w = sz.w * it.s, h = sz.h * it.s, c = Math.abs(Math.cos(it.r)), sn = Math.abs(Math.sin(it.r));
      const bw = (w * c + h * sn) / 2, bh = (w * sn + h * c) / 2, m = CH * 0.05;
      it.x = Math.max(m + bw, Math.min(CW - m - bw, it.x)); it.y = Math.max(m + bh, Math.min(CH - m - bh, it.y));
      items.push(it); taken.push(boxOf(it.x, it.y, w, h));
      return it;
    },
    stroke(points, mode, color, size) {
      const s = { mode, color, size, points, sparkles: [], hue: Math.floor(r() * 360), magic: true };
      if (mode === 'glitter') points.forEach((p, i) => i % 2 || addSparkles(s, p));
      strokes.push(s); return s;
    },
    dot(x, y, color, size, mode = 'neon') { return B.stroke([{ x, y }], mode, color, size); },
    // best of several spots for a w×h box (fractions of the photo)
    spot(cands, w, h) {
      let best = null, bc = 1e9;
      cands.forEach(([nx, ny, pen = 0]) => { const c = cost(boxOf(nx * CW, ny * CH, w, h)) + pen + r() * 0.05; if (c < bc) { bc = c; best = [nx * CW, ny * CH]; } });
      return { x: best[0], y: best[1], cost: bc };
    },
    // a point in face space: u along the eyes, v up the head, both in face widths
    fp(fc, u, v) {
      const c = Math.cos(fc.tilt), s = Math.sin(fc.tilt), w = fc.w;
      return { x: fc.c.x + (u * c + v * s) * w, y: fc.c.y + (u * s - v * c) * w };
    },
  };
  return B;
}

/* ---------------- shape helpers ---------------- */
function bez(p0, p1, p2, n = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; out.push({ x: a * p0.x + b * p1.x + c * p2.x, y: a * p0.y + b * p1.y + c * p2.y }); }
  return out;
}
function heartPts(cx, cy, s, rot = 0, n = 36) {
  const out = [], c = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) / 17, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    out.push({ x: cx + (x * c - y * si) * s, y: cy + (x * si + y * c) * s });
  }
  return out;
}
function starPts(cx, cy, s, rot = 0) {
  const out = [];
  for (let i = 0; i <= 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr }); }
  return out;
}
function ellipsePts(cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 48) {
  const out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }); } return out;
}
function snowflakeStrokes(B, x, y, s, color) {
  const rot = B.r() * Math.PI;
  for (let k = 0; k < 3; k++) {
    const a = rot + k * Math.PI / 3, dx = Math.cos(a) * s, dy = Math.sin(a) * s;
    B.stroke([{ x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }], 'neon', color, Math.max(4, s * 0.28));
  }
}
function kiraMarks(B, x, y, s, color = '#fff6b0') { // manga sparkle lines
  [-0.9, -0.35, 0.2].forEach(a => {
    const c = Math.cos(a - Math.PI / 2), si = Math.sin(a - Math.PI / 2);
    B.stroke([{ x: x + c * s * 0.45, y: y + si * s * 0.45 }, { x: x + c * s, y: y + si * s }], 'neon', color, Math.max(3, s * 0.12));
  });
}

/* ---------------- face decorations ---------------- */
const HAT_FIT = { // width in face widths, height up the head, extra spin
  hat: [1.5, 0.95, -0.12], elfhat: [1.5, 0.95, -0.12], antlers: [1.75, 0.95, 0], catears: [1.35, 0.92, 0],
  bunnyears: [1.15, 1.2, 0], tiara: [0.95, 0.78, 0], bowpink: [0.8, 0.85, 0.35], bowlilac: [0.8, 0.85, 0.35],
};
function faceSticker(B, fc, id) {
  if (id === 'heartglasses') return B.sticker(id, B.fp(fc, 0, 0.02).x, B.fp(fc, 0, 0.02).y, fc.w * 1.1, fc.tilt, false);
  const [wid, up, spin] = HAT_FIT[id] || [1.3, 0.9, 0];
  const p = B.fp(fc, id.startsWith('bow') ? 0.38 : 0, up);
  return B.sticker(id, p.x, p.y, fc.w * wid, fc.tilt + spin + (B.r() - 0.5) * 0.12, false);
}
const DOODLES = {
  catEars(B, fc, col) {
    [-1, 1].forEach(sd => B.stroke([B.fp(fc, sd * 0.62, 0.62), B.fp(fc, sd * 0.55, 1.12), B.fp(fc, sd * 0.2, 0.84)], 'neon', col, 9 * B.f));
  },
  whiskers(B, fc, col) {
    [-1, 1].forEach(sd => [-0.08, 0, 0.08].forEach(dv => B.stroke([B.fp(fc, sd * 0.42, -0.3 + dv), B.fp(fc, sd * 0.78, -0.27 + dv * 1.8)], 'normal', col, 5 * B.f)));
  },
  blushHatch(B, fc) {
    [-1, 1].forEach(sd => [0, 1, 2].forEach(k => {
      const a = B.fp(fc, sd * 0.3 + (k - 1) * 0.07, -0.22), b = B.fp(fc, sd * 0.3 + (k - 1) * 0.07 + 0.05, -0.12);
      B.stroke([a, b], 'normal', '#ff6b9a', 5 * B.f);
    }));
  },
  hearts(B, fc, col) {
    [-1, 1].forEach(sd => { const p = B.fp(fc, sd * 0.85, 0.55); B.stroke(heartPts(p.x, p.y, fc.w * 0.13, sd * 0.3), 'neon', col, 7 * B.f); });
  },
  halo(B, fc) {
    const p = B.fp(fc, 0, 1.05);
    B.stroke(ellipsePts(p.x, p.y, fc.w * 0.42, fc.w * 0.1).map(q => rotAround(q, p, fc.tilt)), 'neon', '#ffd93d', 9 * B.f);
  },
  horns(B, fc) {
    [-1, 1].forEach(sd => B.stroke(bez(B.fp(fc, sd * 0.32, 0.78), B.fp(fc, sd * 0.55, 0.95), B.fp(fc, sd * 0.48, 1.22), 14), 'neon', '#ff3b4f', 11 * B.f));
  },
  crown(B, fc) {
    const pts = [[-0.4, 0.82], [-0.4, 1.12], [-0.2, 0.95], [0, 1.2], [0.2, 0.95], [0.4, 1.12], [0.4, 0.82], [-0.4, 0.82]];
    B.stroke(pts.map(([u, v]) => B.fp(fc, u, v)), 'neon', '#ffd93d', 9 * B.f);
  },
  antlersDoodle(B, fc) {
    [-1, 1].forEach(sd => {
      B.stroke([B.fp(fc, sd * 0.3, 0.8), B.fp(fc, sd * 0.45, 1.05), B.fp(fc, sd * 0.62, 1.3)], 'neon', '#c98a5a', 10 * B.f);
      B.stroke([B.fp(fc, sd * 0.45, 1.05), B.fp(fc, sd * 0.68, 1.08)], 'neon', '#c98a5a', 10 * B.f);
      B.stroke([B.fp(fc, sd * 0.54, 1.18), B.fp(fc, sd * 0.4, 1.36)], 'neon', '#c98a5a', 10 * B.f);
    });
  },
  redNose(B, fc) {
    const n = fc.nose || B.fp(fc, 0, -0.28);
    B.dot(n.x, n.y, '#ff2d3c', fc.w * 0.16);
  },
  sparkMarks(B, fc) { const p = B.fp(fc, 0.72, 0.5); kiraMarks(B, p.x, p.y, fc.w * 0.3); },
};
function rotAround(q, c, a) { const s = Math.sin(a), co = Math.cos(a), dx = q.x - c.x, dy = q.y - c.y; return { x: c.x + dx * co - dy * s, y: c.y + dx * s + dy * co }; }

/* ---------------- building blocks ---------------- */
const PARTS = {
  // glowing string lights across the top
  lights(B) {
    const bulbs = B.mix('bulbs'), y0 = CH * (0.035 + B.r() * 0.03), swags = CW > CH * 1.2 ? 3 : 2, sag = CH * (0.06 + B.r() * 0.03);
    for (let k = 0; k < swags; k++) {
      const x0 = -CW * 0.02 + (CW * 1.04) * k / swags, x1 = -CW * 0.02 + (CW * 1.04) * (k + 1) / swags;
      const pts = bez({ x: x0, y: y0 }, { x: (x0 + x1) / 2, y: y0 + sag * 2 }, { x: x1, y: y0 }, 30);
      B.stroke(pts, 'normal', '#2f5d3a', 4 * B.f);
      for (let i = 3; i < pts.length - 2; i += 5) {
        const p = pts[i];
        B.dot(p.x, p.y + 9 * B.f, bulbs[(i + k * 3) % bulbs.length], 24 * B.f);
        B.dot(p.x, p.y + 2 * B.f, '#2f5d3a', 7 * B.f, 'normal');
      }
    }
    return { top: y0 + sag + 40 * B.f };
  },
  // a sagging garland from one side with charms hanging off it
  garland(B) {
    const left = B.r() < 0.5, mode = B.plan.main.garland, col = B.pick(B.mix('pen'));
    const a = { x: left ? -CW * 0.02 : CW * 1.02, y: CH * (0.42 + B.r() * 0.15) };
    const c = { x: CW * (left ? 0.6 : 0.4), y: -CH * 0.02 };
    const ctrl = { x: CW * (left ? 0.18 : 0.82), y: CH * 0.08 };
    const pts = bez(a, ctrl, c, 50);
    B.stroke(pts, mode, col, (mode === 'rainbow' ? 9 : 8) * B.f);
    const ids = B.mix('hang'), px = CH * 0.12;
    [0.16, 0.34, 0.52, 0.7, 0.86].forEach(t => {
      const p = pts[Math.round(t * 50)], drop = px * (0.55 + B.r() * 0.25);
      B.stroke([p, { x: p.x, y: p.y + drop * 0.5 }], 'normal', '#8a6d5a', 2.5 * B.f);
      B.sticker(B.fresh(ids), p.x, p.y + drop, px * (0.85 + B.r() * 0.3), (B.r() - 0.5) * 0.4);
    });
  },
  // a row of little stickers (animal faces etc.), above heads when we know where they are
  row(B) {
    const ids = B.mix('row'), n = CW > CH ? 5 : 4, px = CH * 0.115;
    const topFace = B.faces.length ? Math.min(...B.faces.map(f => f.y - f.h * 0.6)) : CH * 0.3;
    const y = Math.max(CH * 0.12, Math.min(CH * 0.3, topFace - px * 0.4));
    const x0 = CW * (0.18 + B.r() * 0.12), x1 = CW * (0.82 - B.r() * 0.08);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * Math.PI) * -CH * 0.03 + (B.r() - 0.5) * CH * 0.02;
      B.sticker(B.fresh(ids), x, yy, px, (B.r() - 0.5) * 0.35);
    }
  },
  // a big greeting, wherever it covers the fewest faces
  caption(B, { prefer = 'any' } = {}) {
    if (B.plan.noText) return;
    const text = B.plan.caption || B.pick(B.mix('words'));
    const maxW = CW * (text.includes('\n') ? 0.5 : 0.62), h = CH * (text.includes('\n') ? 0.26 : 0.15);
    const all = [[0.5, 0.84], [0.5, 0.15], [0.32, 0.8], [0.68, 0.8], [0.32, 0.2], [0.68, 0.2], [0.26, 0.5], [0.74, 0.5]];
    const cands = all.map(([x, y]) => [x, y, prefer === 'top' ? (y < 0.3 ? 0 : 0.25) : prefer === 'bottom' ? (y > 0.7 ? 0 : 0.25) : 0]);
    const sp = B.spot(cands, maxW, h);
    const it = B.text(text, sp.x, sp.y, maxW, { rot: (B.r() - 0.5) * 0.22 });
    // sparkles next to it
    const sz = itemSize(it), half = (sz.w * it.s) / 2;
    if (B.r() < 0.75) B.sticker('sparkle', sp.x + half + CH * 0.03, sp.y - CH * 0.05, CH * 0.09, 0, false);
    if (B.r() < 0.5) kiraMarks(B, sp.x - half - CH * 0.01, sp.y - CH * 0.02, CH * 0.06);
    return it;
  },
  // tilted Japanese text up one side
  jp(B) {
    if (B.plan.noText) return;
    const left = B.faces.length ? B.faces.reduce((s, f) => s + f.c.x, 0) / B.faces.length > CW / 2 : B.r() < 0.5;
    const x = CW * (left ? 0.1 : 0.9), y = CH * (0.3 + B.r() * 0.15);
    B.text(B.pick(B.mix('jp')), x, y, CH * 0.42, { rot: left ? -1.05 : 1.05, font: 'gal', color: B.pick(['#ff5fa2', '#9b5de5', '#3b5bdb', '#e8394d']), maxS: 1 });
  },
  // two big friends in the bottom corners
  corners(B) {
    const ids = B.mix('corner'), px = CH * (0.22 + B.r() * 0.05);
    const a = B.fresh(ids), b = B.r() < 0.5 ? a : B.fresh(ids);
    B.sticker(a, CW * 0.1, CH * 0.84, px, -0.15);
    B.sticker(b, CW * 0.9, CH * 0.84, px, 0.15);
  },
  // small things scattered round the edges
  confetti(B) {
    const ids = [...B.mix('stick'), 'sparkle', 'star'], n = 4 + Math.floor(B.r() * 3);
    const edge = [[0.08, 0.12], [0.92, 0.1], [0.06, 0.45], [0.94, 0.5], [0.3, 0.06], [0.7, 0.07], [0.15, 0.7], [0.85, 0.68]];
    edge.sort(() => B.r() - 0.5).slice(0, n).forEach(([x, y]) => {
      const sp = B.spot([[x, y]], CH * 0.1, CH * 0.1);
      if (sp.cost < 0.35) B.sticker(B.fresh(ids), sp.x, sp.y, CH * (0.08 + B.r() * 0.05));
    });
    for (let i = 0; i < 8; i++) B.dot(CW * B.r(), CH * (B.r() < 0.5 ? B.r() * 0.15 : 0.85 + B.r() * 0.15), B.pick(['#ffffff', '#fff3a6', B.pick(B.mix('pen'))]), (6 + B.r() * 8) * B.f);
  },
  // snowflakes / hearts / stars around one person
  halo(B) {
    const fc = B.faces.length ? B.pick(B.faces) : { c: { x: CW * 0.5, y: CH * 0.42 }, w: CH * 0.32 };
    const kind = B.plan.main.halo, col = kind === 'snow' ? '#a9dcff' : kind === 'hearts' ? '#ff6fa8' : '#ffd93d';
    const n = 14, rx = fc.w * 0.98, ry = fc.w * 1.25, cy = fc.c.y + fc.w * 0.12;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * 1.15 + (Math.PI * 1.3) * (i / (n - 1)) + (B.r() - 0.5) * 0.12;
      const x = fc.c.x + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, s = Math.max(CH * 0.022, fc.w * (0.06 + B.r() * 0.04));
      if (x < 0 || x > CW || y < 0 || y > CH) continue;
      if (kind === 'snow') snowflakeStrokes(B, x, y, s, B.r() < 0.5 ? col : '#ffffff');
      else if (kind === 'hearts') B.stroke(heartPts(x, y, s * 1.2, (B.r() - 0.5) * 0.6), 'neon', col, 5 * B.f);
      else B.stroke(starPts(x, y, s * 1.3, B.r()), 'neon', col, 5 * B.f);
    }
  },
  // glowing dotted border + doodle hearts / stars in two corners
  border(B) {
    const col = B.pick(B.mix('pen')), m = CH * 0.035, step = CH * 0.045;
    const path = [[m, m, CW - m, m], [CW - m, m, CW - m, CH - m], [CW - m, CH - m, m, CH - m], [m, CH - m, m, m]];
    path.forEach(([x0, y0, x1, y1]) => {
      const L = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(L / step);
      for (let i = 0; i < n; i++) B.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col, 8 * B.f);
    });
    const shape = B.plan.main.halo === 'stars' ? starPts : heartPts;
    B.stroke(shape(CW * 0.09, CH * 0.11, CH * 0.06, -0.3), 'neon', col, 7 * B.f);
    B.stroke(shape(CW * 0.91, CH * 0.89, CH * 0.06, 0.3), 'neon', col, 7 * B.f);
  },
  // a little pile of vintage postage stamps with an ink postmark over them
  mail(B) {
    const left = B.faces.length ? B.faces.reduce((s, f) => s + f.c.x, 0) / B.faces.length > CW / 2 : B.r() < 0.5;
    const sp = B.spot([[left ? 0.14 : 0.86, 0.78], [left ? 0.14 : 0.86, 0.22], [left ? 0.86 : 0.14, 0.78]], CH * 0.42, CH * 0.36);
    const stamps = ['p_tree', 'p_santa', 'p_reindeer', 'p_snowman', 'p_wreath', 'p_candle'].sort(() => B.r() - 0.5);
    const px = CH * 0.2, dir = sp.x < CW / 2 ? 1 : -1;
    B.sticker(stamps[0], sp.x - dir * px * 0.28, sp.y + px * 0.08, px, -0.22 * dir);
    B.sticker(stamps[1], sp.x + dir * px * 0.32, sp.y - px * 0.12, px, 0.16 * dir);
    B.sticker(B.pick(['i_postmark', 'i_postmark', 'i_approved', 'i_dontopen']), sp.x + dir * px * 0.15, sp.y + px * 0.38, px * 1.35, (B.r() - 0.5) * 0.3);
  },
  // face things: hats/ears stickers and neon doodles, plus a speech bubble
  faces(B, { doodle = 0.45, bubble = 0.6 } = {}) {
    if (!B.faces.length) return false;
    const hats = B.mix('hats').slice().sort(() => B.r() - 0.5), col = B.pick(B.mix('pen'));
    B.faces.forEach((fc, k) => {
      if (B.r() < doodle) {
        const ds = B.mix('doodle').slice().sort(() => B.r() - 0.5).slice(0, 1 + (B.r() < 0.5 ? 1 : 0));
        ds.forEach(d => DOODLES[d]?.(B, fc, col));
      } else {
        faceSticker(B, fc, hats[k % hats.length]);
        if (B.r() < 0.5) DOODLES.blushHatch(B, fc);
      }
    });
    if (B.r() < bubble && B.mix('bubble').length) {
      const fc = B.faces[0], side = fc.c.x > CW / 2 ? -1 : 1, p = B.fp(fc, side * 1.05, 0.55);
      B.sticker(B.pick(B.mix('bubble')), Math.max(CH * 0.1, Math.min(CW - CH * 0.1, p.x)), Math.max(CH * 0.08, p.y), CH * 0.15, side * 0.2);
    }
    return true;
  },
};

/* Recipes: each photo gets a different one, like a page of purikura */
const RECIPES = [
  B => { PARTS.faces(B); PARTS.corners(B); PARTS.caption(B, { prefer: 'bottom' }); PARTS.confetti(B); },      // bears + "Let it snow!"
  B => { PARTS.lights(B); PARTS.row(B); PARTS.jp(B); PARTS.faces(B, { doodle: 0.3, bubble: 0.8 }); },          // lights + animal row
  B => { PARTS.garland(B); PARTS.faces(B, { doodle: 0.7, bubble: 0.5 }); if (B.r() < 0.6) PARTS.caption(B, { prefer: 'bottom' }); }, // hanging garland
  B => { PARTS.caption(B, { prefer: 'top' }); PARTS.halo(B); PARTS.faces(B, { doodle: 0.5, bubble: 0 }); PARTS.confetti(B); }, // snow halo
  B => { PARTS.border(B); PARTS.faces(B, { doodle: 0.6 }); PARTS.caption(B); },                                 // glowing border
  B => { PARTS.lights(B); PARTS.corners(B); PARTS.faces(B, { doodle: 0.3, bubble: 0.3 }); PARTS.caption(B, { prefer: 'bottom' }); },
  B => { PARTS.mail(B); PARTS.faces(B, { doodle: 0.25, bubble: 0.2 }); PARTS.caption(B); if (B.r() < 0.6) PARTS.confetti(B); }, // vintage post
];
const MAIL_RECIPE = RECIPES.length - 1;

/* ---------------- run ---------------- */
ed.magicRun = 0;
function clearMagic(ph) {
  const oldItems = new Set(ph.items.filter(it => it.magic)), oldStrokes = new Set(ph.strokes.filter(s => s.magic));
  ph.items = ph.items.filter(it => !oldItems.has(it));
  ph.strokes = ph.strokes.filter(s => !oldStrokes.has(s));
  ph.history = ph.history.filter(h => !(h.t === 'item' && oldItems.has(h.item)) && !(h.t === 'stroke' && oldStrokes.has(h.s)));
}
function decoratePhoto(ph, plan, idx, run, recipe) {
  clearMagic(ph);
  const r = rng(run * 7919 + idx * 104729 + 3);
  const B = Builder(ph, plan, r, idx); B.plan = plan;
  RECIPES[recipe](B);
  B.strokes.forEach(s => { ph.strokes.push(s); ph.history.push({ t: 'stroke', s }); });
  B.items.forEach(it => { ph.items.push(it); ph.history.push({ t: 'item', item: it }); });
  rebuildInk(ph);
}
/* Previous / next look: snapshots of every photo's decorations, taken before each Magic run */
ed.magicPast = []; ed.magicFuture = [];
function snapLooks() {
  const m = new Map();
  state.photos.forEach(ph => {
    const map = new Map();
    const items = ph.items.map(o => { const c = { ...o }; map.set(o, c); return c; });
    const strokes = ph.strokes.map(o => { const c = { ...o }; map.set(o, c); return c; });
    const history = ph.history.map(h => h.t === 'item' ? { t: 'item', item: map.get(h.item) || h.item } : { t: 'stroke', s: h.s && (map.get(h.s) || h.s) });
    m.set(ph, { items, strokes, history });
  });
  return m;
}
function putLooks(m) {
  state.photos.forEach((ph, i) => {
    const s = m.get(ph); if (!s) return;
    ph.items = s.items; ph.strokes = s.strokes; ph.history = s.history;
    rebuildInk(ph); updateThumb(i);
  });
  ed.selected = null; markDirty();
}
function magicSyncNav() {
  $('#btn-magic-back').disabled = !ed.magicPast.length;
  $('#btn-magic-fwd').disabled = !ed.magicFuture.length;
}
window.magicSyncNav = magicSyncNav;
function magicStep(dir) {
  const from = dir < 0 ? ed.magicPast : ed.magicFuture, to = dir < 0 ? ed.magicFuture : ed.magicPast;
  if (!from.length || magicBusy) return;
  to.push(snapLooks()); putLooks(from.pop()); magicSyncNav();
  sfx.tick(); toast(dir < 0 ? '↶ Back to the previous look' : '↷ Forward to the next look', 1800);
}
$('#btn-magic-back').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); magicStep(-1); });
$('#btn-magic-fwd').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); magicStep(1); });

let magicBusy = false;
async function magicDecorate() {
  if (magicBusy || !state.photos.length) return;
  magicBusy = true;
  const btn = $('#btn-magic'), label = btn.textContent;
  btn.disabled = true; btn.textContent = '✨ Decorating…';
  try {
    try { await withTimeout(loadFaces(), faceDetector ? 1 : 15000); } catch (e) { console.warn('faces unavailable', e); }
    const prompt = $('#magic-input').value.trim();
    ed.magicPast.push(snapLooks()); if (ed.magicPast.length > 25) ed.magicPast.shift();
    ed.magicFuture = []; magicSyncNav();
    ed.magicRun++;
    const r = rng(ed.magicRun * 31 + Date.now() % 997);
    const plan = magicPlan(prompt, r);
    const targets = $('#magic-all').checked ? state.photos.map((_, i) => i) : [ed.idx];
    const mail = plan.moods.some(x => x.mail), vintage = plan.main.id === 'vintage';
    let order = RECIPES.map((_, i) => i).filter(i => i !== MAIL_RECIPE || mail).sort(() => r() - 0.5);
    if (vintage) order = [MAIL_RECIPE, ...order.filter(i => i !== MAIL_RECIPE)];
    targets.forEach((i, k) => { decoratePhoto(state.photos[i], plan, i, ed.magicRun, order[(k + (targets.length === 1 ? ed.magicRun : 0)) % order.length]); updateThumb(i); });
    ed.selected = null; markDirty();
    const found = targets.some(i => state.photos[i].faces?.length);
    toast(found ? '✨ Done! Tap anything to move, copy or delete it. Press again for a new look'
      : '✨ Done! Press again for a new look (tip: faces work best looking at the camera)', 4200);
  } catch (err) {
    console.error(err);
    toast('✨ Magic hit a snag (' + err.message + '). Try Stamps instead!', 6000);
  } finally {
    magicBusy = false; btn.disabled = false; btn.textContent = label;
  }
}
$('#btn-magic').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); magicDecorate(); });
$('#magic-input').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') { e.preventDefault(); $('#magic-input').blur(); magicDecorate(); }
});
$$('#magic-chips button').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation(); $('#magic-input').value = b.dataset.p; magicDecorate();
}));
