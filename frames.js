/* The Christmas Photobooth: modern frames (Luxe Velvet, Editorial Bold, Film Polaroid, Y2K Chrome)
   Each frame paints its own background, draws each photo its own way, then adds
   decorations and the footer text. Sizes scale with the layout, so every layout works. */
'use strict';

const FX = {
  _cache: {},
  /* small random-pixel tile, used as grain / velvet texture */
  noise(key, rgb, alpha, stretchY = 1) {
    if (this._cache[key]) return this._cache[key];
    const n = 220, c = document.createElement('canvas');
    c.width = n; c.height = n;
    const x = c.getContext('2d'), d = x.createImageData(n, n), r = rng(key.length * 97 + 13);
    for (let i = 0; i < n * n; i++) {
      d.data[i * 4] = rgb[0]; d.data[i * 4 + 1] = rgb[1]; d.data[i * 4 + 2] = rgb[2];
      d.data[i * 4 + 3] = Math.round(r() * alpha * 255);
    }
    x.putImageData(d, 0, 0);
    let out = c;
    if (stretchY !== 1) { // vertical streaks, like velvet pile
      out = document.createElement('canvas'); out.width = n; out.height = n * stretchY;
      out.getContext('2d').drawImage(c, 0, 0, n, n * stretchY);
    }
    return (this._cache[key] = out);
  },
  texture(ctx, key, rgb, alpha, x, y, w, h, stretchY = 1) {
    const p = ctx.createPattern(this.noise(key, rgb, alpha, stretchY), 'repeat');
    ctx.save(); ctx.fillStyle = p; ctx.fillRect(x, y, w, h); ctx.restore();
  },
  gold(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    [[0, '#fff2c4'], [0.28, '#e2b85c'], [0.5, '#9a6f26'], [0.7, '#f6dc8f'], [1, '#b8862f']].forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  },
  chrome(ctx, y0, y1, x0 = 0, x1 = 0) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    [[0, '#ffffff'], [0.35, '#dfe5ee'], [0.5, '#8b95a7'], [0.53, '#4a5263'], [0.75, '#c3ccda'], [1, '#ffffff']].forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  },
  ball(ctx, x, y, r, kind) {
    const stops = {
      gold: ['#fff7da', '#f1cf7a', '#a67a2a', '#5e4212'],
      red: ['#ff9a9a', '#c8222f', '#7a0f19', '#4f0810'],
      chrome: ['#ffffff', '#eef2f8', '#9ba6b9', '#454d5e', '#d4dbe6'],
      holo: ['#ffffff', '#ffc9ec', '#b9a4ff', '#7fd9ff', '#e8f6ff'],
    }[kind];
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  },
  /* hanging bauble: thread from (x, y0) down to the ball */
  bauble(ctx, x, y0, len, r, kind, capFill) {
    ctx.save();
    ctx.strokeStyle = capFill; ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + len); ctx.stroke();
    ctx.fillStyle = capFill;
    roundRect(ctx, x - r * 0.3, y0 + len - r * 0.05, r * 0.6, r * 0.38, r * 0.08); ctx.fill();
    FX.ball(ctx, x, y0 + len + r * 1.2, r, kind);
    ctx.restore();
    return y0 + len + r * 1.2;
  },
  spark(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.scale(r / 10, r / 10);
    ctx.fill(new Path2D('M0 -10 C1 -2 2 -1 10 0 C2 1 1 2 0 10 C-1 2 -2 1 -10 0 C-2 -1 -1 -2 0 -10Z'));
    ctx.restore();
  },
  flake(ctx, x, y, r, lw) {
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.6); ctx.lineTo(-r * 0.3, -r * 0.9);
      ctx.moveTo(0, -r * 0.6); ctx.lineTo(r * 0.3, -r * 0.9);
      ctx.stroke(); ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  },
  LEAF: null,
  holly(ctx, x, y, size, leafFill, berry) {
    FX.LEAF = FX.LEAF || new Path2D('M0,0 Q6,-9 12,-6 Q14,-13 21,-11 Q21,-4 28,-4 Q34,-2 36,0 Q30,4 24,3 Q22,10 15,7 Q10,9 8,5 Q3,5 0,0Z');
    const k = size / 36;
    ctx.save(); ctx.translate(x, y);
    [[-1, -0.32], [1, 0.32]].forEach(([dir, a]) => {
      ctx.save(); ctx.scale(dir * k, k); ctx.rotate(-0.32); ctx.translate(2, 0);
      ctx.fillStyle = leafFill; ctx.fill(FX.LEAF);
      ctx.restore();
    });
    [[-0.17, -0.12], [0.17, -0.12], [0, -0.38]].forEach(([bx, by]) => FX.ball(ctx, bx * size, by * size, size * 0.17, berry));
    ctx.restore();
  },
  /* fit text to a width: returns the font size to use */
  fit(ctx, font, text, want, maxW) {
    ctx.font = font(want);
    const w = ctx.measureText(text).width;
    return w > maxW ? Math.floor(want * maxW / w) : want;
  },
  /* draw centred text with letter spacing (canvas letterSpacing isn't everywhere yet) */
  spaced(ctx, text, cx, y, em) {
    const chars = [...text], sp = em * parseFloat(ctx.font.match(/(\d+(\.\d+)?)px/)[1]);
    const ws = chars.map(ch => ctx.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
    let x = cx - total / 2;
    ctx.save(); ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += ws[i] + sp; });
    ctx.restore();
    return total;
  },
};

/* where the photos are, and how much room the footer has */
function frameGeo(s) {
  const cw = s.cw + PAD * 2, ch = s.ch + PAD * 2;
  const top = Math.min(...s.cells.map(c => c.y)), bottom = Math.max(...s.cells.map(c => c.y)) + ch;
  const left = Math.min(...s.cells.map(c => c.x)), right = Math.max(...s.cells.map(c => c.x)) + cw;
  return { cw, ch, top, bottom, left, right, fy: bottom, F: s.H - bottom };
}

const MODERN_THEMES = {
  /* ---------------- Luxe Velvet ---------------- */
  luxe: {
    modern: true, top: 40, foot: 300, ink: '#b8862f',
    fonts: ['60px "Pinyon Script"', '600 24px Cinzel'],
    paint(ctx, W, H) {
      const g = ctx.createRadialGradient(W * 0.35, H * 0.22, 0, W * 0.35, H * 0.22, Math.hypot(W, H) * 0.8);
      g.addColorStop(0, '#2f5a45'); g.addColorStop(0.55, '#163024'); g.addColorStop(1, '#0b1b13');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      FX.texture(ctx, 'velvet', [255, 255, 255], 0.09, 0, 0, W, H, 5);
    },
    swatch(ctx, W, H) {
      this.paint(ctx, W, H);
      ctx.strokeStyle = FX.gold(ctx, 0, 0, W, H);
      ctx.lineWidth = 6; ctx.strokeRect(14, 14, W - 28, H - 28);
      ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52);
      ctx.fillStyle = FX.gold(ctx, 0, 0, W, H);
      [[60, 70, 18], [W - 64, H - 74, 22], [W - 90, 70, 10]].forEach(([x, y, r]) => FX.spark(ctx, x, y, r));
      FX.bauble(ctx, 70, 26, 150, 34, 'red', FX.gold(ctx, 0, 0, W, H));
      FX.bauble(ctx, W - 70, 26, 90, 28, 'gold', FX.gold(ctx, 0, 0, W, H));
    },
    drawPhoto(ctx, img, c, s) {
      const x = c.x + PAD, y = c.y + PAD, o = Math.max(9, s.cw * 0.016);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, s.cw, s.ch);
      ctx.restore();
      ctx.drawImage(img, x, y);
      ctx.strokeStyle = FX.gold(ctx, x - o, y - o, x + s.cw + o, y + s.ch + o);
      ctx.lineWidth = Math.max(3, s.cw * 0.0045);
      ctx.strokeRect(x - o, y - o, s.cw + 2 * o, s.ch + 2 * o);
    },
    finish(ctx, s) {
      const { W, H } = s, G = frameGeo(s), F = G.F, fy = G.fy;
      const gold = FX.gold(ctx, 0, 0, W, H);
      // double gold border with corner flourishes
      const b = Math.min(W, H) * 0.026, b2 = b * 1.55;
      ctx.strokeStyle = gold;
      ctx.lineWidth = Math.max(4, b * 0.2); ctx.strokeRect(b, b, W - 2 * b, H - 2 * b);
      ctx.lineWidth = Math.max(2, b * 0.08); ctx.strokeRect(b2, b2, W - 2 * b2, H - 2 * b2);
      const fl = b * 3.2;
      ctx.lineWidth = Math.max(2, b * 0.1);
      [[b2, b2, 1, 1], [W - b2, b2, -1, 1], [b2, H - b2, 1, -1], [W - b2, H - b2, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + sy * fl); ctx.quadraticCurveTo(x, y, x + sx * fl, y);
        ctx.moveTo(x + sx * b * 0.6, y + sy * fl * 0.75); ctx.quadraticCurveTo(x + sx * b * 0.8, y + sy * b * 0.8, x + sx * fl * 0.75, y + sy * b * 0.6);
        ctx.stroke();
      });
      // baubles hanging under the photos
      const u = F / 100;
      FX.bauble(ctx, G.left + G.cw * 0.1, fy, u * 20, u * 10, 'red', gold);
      FX.bauble(ctx, G.right - G.cw * 0.17, fy, u * 10, u * 8.5, 'gold', gold);
      FX.bauble(ctx, G.right - G.cw * 0.07, fy, u * 28, u * 6, 'red', gold);
      // holly + gold sparkles
      FX.holly(ctx, W / 2, fy + F * 0.27, F * 0.27, gold, 'red');
      ctx.fillStyle = gold;
      [[W / 2 - F * 0.42, fy + F * 0.22, F * 0.03], [W / 2 + F * 0.36, fy + F * 0.18, F * 0.022], [G.left + G.cw * 0.28, fy + F * 0.12, F * 0.018]].forEach(([x, y, r]) => FX.spark(ctx, x, y, r));
      ctx.strokeStyle = gold;
      FX.flake(ctx, G.left + G.cw * 0.03, fy + F * 0.08, F * 0.03, Math.max(1.5, F * 0.004));
      FX.flake(ctx, G.right - G.cw * 0.28, fy + F * 0.1, F * 0.022, Math.max(1.5, F * 0.004));
      // Merry Christmas (script) + date
      const script = sz => `${sz}px "Pinyon Script", "Great Vibes", cursive`;
      const maxW = Math.min((G.right - G.left) * 0.7, F * 4.2);
      const sz = FX.fit(ctx, script, 'Merry Christmas', Math.round(F * 0.3), maxW);
      ctx.font = script(sz); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const ty = fy + F * 0.66;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowOffsetY = Math.max(2, sz * 0.025); ctx.shadowBlur = 2;
      ctx.fillStyle = FX.gold(ctx, W / 2 - sz * 3, ty - sz, W / 2 + sz * 3, ty + sz * 0.2);
      ctx.fillText('Merry Christmas', W / 2, ty);
      ctx.restore();
      ctx.font = `600 ${Math.round(Math.max(16, F * 0.05))}px Cinzel, "Playfair Display", serif`;
      ctx.fillStyle = gold; ctx.textBaseline = 'middle';
      const D = dateBits();
      FX.spaced(ctx, `${D.month} ${D.day} · ${D.y}`, W / 2, fy + F * 0.8, 0.42);
    },
  },

  /* ---------------- Editorial Bold ---------------- */
  edit: {
    modern: true, top: st => (st === 'hstrip' ? 250 : 370), foot: 150, ink: '#b3121f', mast: true,
    fonts: ['800 60px "Bodoni Moda"', 'italic 500 40px "Bodoni Moda"', '500 20px Oswald'],
    paint(ctx, W, H) {
      ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H);
      FX.texture(ctx, 'paper', [120, 100, 80], 0.04, 0, 0, W, H);
    },
    swatch(ctx, W, H) {
      this.paint(ctx, W, H);
      const sz = FX.fit(ctx, z => `800 ${z}px "Bodoni Moda", serif`, 'MERRY XMAS', 96, W - 60);
      ctx.font = `800 ${sz}px "Bodoni Moda", serif`; ctx.fillStyle = '#b3121f'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('MERRY XMAS', W / 2, 30 + sz * 0.72);
      ctx.fillStyle = '#111'; ctx.fillRect(30, 44 + sz * 0.72, W - 60, 5);
      this.stripe(ctx, 0, H - 26, W, 26);
    },
    stripe(ctx, x, y, w, h) {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#b3121f';
      for (let i = -h; i < w + h; i += h * 1.4) {
        ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h * 0.7, y + h); ctx.lineTo(x + i + h * 1.4, y); ctx.lineTo(x + i + h * 0.7, y); ctx.fill();
      }
      ctx.restore();
    },
    drawPhoto(ctx, img, c, s) {
      const x = c.x + PAD, y = c.y + PAD;
      ctx.drawImage(img, x, y);
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, s.cw, s.ch);
    },
    finish(ctx, s) {
      const { W, H } = s, G = frameGeo(s), F = G.F, fy = G.fy;
      const span = G.right - G.left - PAD * 2, L = G.left + PAD, R = G.right - PAD;
      // masthead bar sits just above the first photo
      const barS = Math.round(Math.max(15, Math.min(28, s.cw * 0.024)));
      const barBottom = G.top + PAD - Math.max(18, s.ch * 0.03), barTop = barBottom - barS * 2.3;
      ctx.fillStyle = '#111';
      ctx.fillRect(L, barTop, span, Math.max(3, barS * 0.18));
      ctx.fillRect(L, barBottom - Math.max(2, barS * 0.08), span, Math.max(2, barS * 0.08));
      ctx.font = `500 ${barS}px Oswald, "Arial Narrow", sans-serif`; ctx.textBaseline = 'middle';
      const by = (barTop + barBottom) / 2 + barS * 0.08;
      const sp = 0.18 * barS, put = (t, align) => {
        const w = [...t].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + sp * (t.length - 1);
        const cx = align === 'l' ? L + w / 2 : align === 'r' ? R - w / 2 : (L + R) / 2;
        FX.spaced(ctx, t, cx, by, 0.18);
      };
      const D = dateBits();
      put('THE HOLIDAY ISSUE', 'l'); put(`NO. ${D.day}`, 'c'); put(`${D.month} ${D.y}`, 'r');
      // SEASON'S GREETINGS: one line when there's width, stacked when the sheet is narrow
      const mast = z => `800 ${z}px "Bodoni Moda", "Playfair Display", serif`;
      const room = barTop - Math.max(18, barS), base = barTop - barS * 0.5;
      const want = Math.round(Math.min(s.ch * 0.34, room * 1.1));
      ctx.fillStyle = '#b3121f'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const one = FX.fit(ctx, mast, 'SEASON’S GREETINGS', want, span);
      if (one >= want * 0.62 || room < want * 1.4) {
        ctx.font = mast(one); ctx.fillText('SEASON’S GREETINGS', W / 2, base);
      } else {
        const sz = Math.min(FX.fit(ctx, mast, 'GREETINGS', want, span), FX.fit(ctx, mast, 'SEASON’S', want, span), Math.round(room / 1.9));
        ctx.font = mast(sz);
        ctx.fillText('SEASON’S', W / 2, base - sz * 0.86);
        ctx.fillText('GREETINGS', W / 2, base);
      }
      // footer: date line, barcode, holly
      ctx.textBaseline = 'middle';
      ctx.font = `500 ${Math.round(Math.max(16, F * 0.085))}px Oswald, sans-serif`; ctx.fillStyle = '#b3121f';
      FX.spaced(ctx, `MERRY CHRISTMAS · ${D.ymd}`, W / 2, fy + F * 0.3, 0.3);
      const bh = F * 0.24, bx = L, bTop = fy + F * 0.5;
      ctx.fillStyle = '#111';
      let x = bx;
      for (let i = 0; i < 38; i++) { const w = [1, 1, 2, 3][(i * 7) % 4] * F * 0.006; ctx.fillRect(x, bTop, w, bh); x += w + [1, 2, 1, 3][(i * 5) % 4] * F * 0.005; }
      ctx.font = `500 ${Math.round(Math.max(10, F * 0.03))}px Oswald, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('FREE · HUGS INCLUDED', bx, bTop + bh + F * 0.015);
      FX.holly(ctx, R - F * 0.12, fy + F * 0.7, F * 0.16, '#1f6b43', 'red');
      // candy-cane stripe along the bottom
      this.stripe(ctx, 0, H - F * 0.05, W, F * 0.05);
    },
  },

  /* ---------------- Film Polaroid ---------------- */
  pola: {
    modern: true, top: 130, foot: 250, ink: '#3a2617',
    fonts: ['40px "Homemade Apple"', '40px "Reenie Beanie"'],
    paint(ctx, W, H) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#cfbb97'); g.addColorStop(1, '#c0a980');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      FX.texture(ctx, 'kraft', [80, 55, 25], 0.16, 0, 0, W, H);
    },
    swatch(ctx, W, H) {
      this.paint(ctx, W, H);
      this.lights(ctx, W, 0, 70, 34);
      ctx.save(); ctx.translate(W - 80, H - 60); ctx.rotate(0.12);
      ctx.fillStyle = '#fbf9f3'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.fillRect(-60, -50, 120, 110); ctx.restore();
    },
    /* fairy lights draped across the top */
    lights(ctx, W, y0, sag, r) {
      const P = Math.max(r * 12, W / Math.max(2, Math.round(W / (r * 13))));
      const wy = x => y0 + r * 0.6 + sag * Math.abs(Math.sin(Math.PI * x / P));
      ctx.save();
      ctx.strokeStyle = '#3b3b2a'; ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath(); for (let x = -10; x <= W + 10; x += 6) x === -10 ? ctx.moveTo(x, wy(x)) : ctx.lineTo(x, wy(x)); ctx.stroke();
      const step = P / 3;
      for (let x = step / 2; x < W; x += step) {
        const y = wy(x);
        const g = ctx.createRadialGradient(x, y + r * 0.9, 0, x, y + r * 0.9, r * 3.4);
        g.addColorStop(0, 'rgba(255,246,200,.95)'); g.addColorStop(0.3, 'rgba(255,213,122,.7)'); g.addColorStop(1, 'rgba(255,179,71,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + r * 0.9, r * 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3b3b2a'; ctx.fillRect(x - r * 0.28, y - r * 0.05, r * 0.56, r * 0.5);
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.45, r * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },
    tape(ctx, kind, x, y, w, h, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 3;
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.clip();
      const q = h / 4;
      if (kind === 0) { // red gingham
        ctx.fillStyle = 'rgba(200,40,50,.5)';
        for (let i = -w / 2; i < w / 2; i += q * 2) ctx.fillRect(i, -h / 2, q, h);
        for (let j = -h / 2; j < h / 2; j += q * 2) ctx.fillRect(-w / 2, j, w, q);
      } else if (kind === 1) { // green with gold sparkles
        ctx.fillStyle = 'rgba(52,118,78,.88)'; ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = '#f4e3b0';
        for (let i = 0; i < 5; i++) FX.spark(ctx, -w / 2 + w * (0.12 + i * 0.19), (i % 2 ? -1 : 1) * h * 0.15, h * (i % 2 ? 0.18 : 0.24));
      } else { // candy stripes
        ctx.fillStyle = 'rgba(196,40,50,.72)';
        for (let i = -w; i < w; i += q * 2.4) { ctx.beginPath(); ctx.moveTo(i, h / 2); ctx.lineTo(i + q * 1.2, h / 2); ctx.lineTo(i + q * 1.2 + h, -h / 2); ctx.lineTo(i + h, -h / 2); ctx.fill(); }
      }
      ctx.restore();
    },
    drawPhoto(ctx, img, c, s, i) {
      const cellW = s.cw + PAD * 2, cellH = s.ch + PAD * 2, r = s.ch / s.cw;
      const cardW = Math.min(cellW, (cellH + 36) / (r * 0.92 + 0.2));
      const m = cardW * 0.04, bot = cardW * 0.16, pw = cardW - 2 * m, phh = pw * r, cardH = m + phh + bot;
      const rot = [-2.4, 2.0, -1.2, 1.7, -2.0, 1.3][i % 6] * Math.PI / 180;
      ctx.save();
      ctx.translate(c.x + cellW / 2, c.y + cellH / 2 + (cardH - cellH) * 0.1); ctx.rotate(rot);
      ctx.shadowColor = 'rgba(60,40,20,.38)'; ctx.shadowBlur = cardW * 0.025; ctx.shadowOffsetY = cardW * 0.008;
      ctx.fillStyle = '#fbf9f3'; ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      ctx.shadowColor = 'transparent';
      const px = -cardW / 2 + m, py = -cardH / 2 + m;
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, pw, phh); ctx.clip();
      ctx.drawImage(img, px, py, pw, phh);
      // faded, warm film look (works without canvas filters)
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,170,90,.45)'; ctx.fillRect(px, py, pw, phh);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(255,246,228,.12)'; ctx.fillRect(px, py, pw, phh);
      ctx.globalCompositeOperation = 'screen';
      const lk = ctx.createRadialGradient(px + pw, py, 0, px + pw, py, pw * 0.6);
      lk.addColorStop(0, 'rgba(255,140,60,.32)'); lk.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = lk; ctx.fillRect(px, py, pw, phh);
      ctx.globalCompositeOperation = 'source-over';
      FX.texture(ctx, 'grain', [255, 255, 255], 0.2, px, py, pw, phh);
      ctx.restore();
      this.tape(ctx, i % 3, [0.08, -0.3, 0.3][i % 3] * cardW, -cardH / 2 + cardW * 0.005, cardW * 0.32, cardW * 0.09, [0.05, -0.13, 0.1][i % 3]);
      ctx.restore();
    },
    finish(ctx, s) {
      const { W, H } = s, G = frameGeo(s), F = G.F, fy = G.fy;
      const r = Math.max(10, s.cw * 0.022);
      this.lights(ctx, W, Math.max(6, G.top * 0.08), Math.min(G.top * 0.45, r * 4.2), r);
      // pine sprig, orange slice, cinnamon
      const pine = (x, y, len, ang) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round';
        ctx.strokeStyle = '#5a3b22'; ctx.lineWidth = len * 0.022; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        for (let i = 0; i < 24; i++) {
          const t = len * (0.05 + i * 0.039), l = len * (0.2 - i * 0.0055);
          ctx.lineWidth = len * 0.017;
          ctx.strokeStyle = '#2f5d3a'; ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(t + l * 0.6, -l); ctx.stroke();
          ctx.strokeStyle = '#3d7246'; ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(t + l * 0.6, l); ctx.stroke();
        }
        ctx.restore();
      };
      const orange = (x, y, rr) => {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = '#d9741f'; ctx.beginPath(); ctx.arc(0, 0, rr, 0, 7); ctx.fill();
        ctx.fillStyle = '#f2a446'; ctx.beginPath(); ctx.arc(0, 0, rr * 0.82, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fbe3b0'; ctx.lineWidth = rr * 0.07;
        for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * 0.785) * rr * 0.8, Math.sin(k * 0.785) * rr * 0.8); ctx.stroke(); }
        ctx.restore();
      };
      const k = F / 100;
      pine(G.left + k * 4, H - k * 18, Math.min(G.cw * 0.32, k * 44), -0.3);
      orange(G.right - k * 13, H - k * 22, k * 10);
      ctx.save(); ctx.translate(G.right - k * 34, H - k * 11); ctx.rotate(-0.35);
      ctx.fillStyle = '#8a4b25'; roundRect(ctx, -k * 9, -k * 1.8, k * 18, k * 3.6, k * 1.5); ctx.fill();
      ctx.fillStyle = '#a6603a'; roundRect(ctx, -k * 9, -k * 1.8, k * 18, k * 1.5, k); ctx.fill();
      ctx.restore();
      // handwriting
      const hand = z => `${z}px "Homemade Apple", "Reenie Beanie", cursive`;
      const sz = FX.fit(ctx, hand, 'merry christmas', Math.round(F * 0.16), (G.right - G.left) * 0.62);
      ctx.font = hand(sz); ctx.fillStyle = '#3a2617'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('merry christmas', W / 2, fy + F * 0.4);
      ctx.font = `${Math.round(F * 0.15)}px "Reenie Beanie", cursive`; ctx.fillStyle = '#5a3d26';
      const D = dateBits();
      ctx.fillText(`${D.dd} · ${D.mm} · ${D.yy}`, W / 2, fy + F * 0.66);
    },
  },

  /* ---------------- Y2K Chrome ---------------- */
  y2k: {
    modern: true, top: 40, foot: 270, ink: '#6c5bd6',
    fonts: ['60px "Bagel Fat One"', '20px Silkscreen'],
    paint(ctx, W, H) {
      const cx = W * 0.45, cy = H * 0.45;
      const g = ctx.createConicGradient ? ctx.createConicGradient(3.6, cx, cy) : ctx.createLinearGradient(0, 0, W, H);
      ['#cfe3ff', '#f3cdfb', '#c9fbea', '#fff1c2', '#d6d9ff', '#ffd0e6', '#cfe3ff'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const h = ctx.createRadialGradient(W * 0.2, H * 0.12, 0, W * 0.2, H * 0.12, Math.max(W, H) * 0.35);
      h.addColorStop(0, 'rgba(255,255,255,.85)'); h.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = h; ctx.fillRect(0, 0, W, H);
      const r = rng(5); ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < (W * H) / 60000; i++) FX.spark(ctx, r() * W, r() * H, 4 + r() * 9);
    },
    swatch(ctx, W, H) {
      this.paint(ctx, W, H);
      ctx.save(); ctx.shadowColor = 'rgba(75,79,138,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
      ctx.fillStyle = FX.chrome(ctx, 20, 110);
      FX.spark(ctx, W - 60, 60, 44); FX.spark(ctx, 54, H - 64, 30);
      FX.ball(ctx, 70, 80, 30, 'chrome'); FX.ball(ctx, W - 74, H - 80, 26, 'holo');
      ctx.restore();
    },
    deco(ctx, fn) { ctx.save(); ctx.shadowColor = 'rgba(75,79,138,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4; fn(); ctx.restore(); },
    drawPhoto(ctx, img, c, s) {
      const x = c.x + PAD, y = c.y + PAD, o = Math.max(10, s.cw * 0.017), rr = s.cw * 0.07;
      ctx.save();
      ctx.shadowColor = 'rgba(70,80,120,.35)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      roundRect(ctx, x - o, y - o, s.cw + 2 * o, s.ch + 2 * o, rr + o); ctx.fillStyle = FX.chrome(ctx, y - o, y + s.ch + o); ctx.fill();
      ctx.restore();
      ctx.save(); roundRect(ctx, x, y, s.cw, s.ch, rr); ctx.clip(); ctx.drawImage(img, x, y); ctx.restore();
    },
    finish(ctx, s) {
      const { W, H } = s, G = frameGeo(s), F = G.F, fy = G.fy;
      const u = s.cw / 100;
      // chrome bits around the photos (corners/edges, away from faces)
      s.cells.forEach((c, i) => {
        const x = c.x + PAD, y = c.y + PAD, w = s.cw, h = s.ch;
        this.deco(ctx, () => {
          const k = i % 4;
          if (k === 0) { ctx.fillStyle = FX.chrome(ctx, y - u * 9, y + u * 9); FX.spark(ctx, x + w + u * 0.5, y + u * 0.5, u * 8); }
          if (k === 1) { FX.ball(ctx, x - u * 0.5, y + h * 0.55, u * 4.8, 'chrome'); ctx.fillStyle = FX.chrome(ctx, y, y + h); roundRect(ctx, x - u * 1.8, y + h * 0.55 - u * 6.4, u * 2.6, u * 1.6, u * 0.4); ctx.fill(); }
          if (k === 2) { FX.ball(ctx, x + w + u * 0.3, y + h - u * 1, u * 4, 'holo'); }
          if (k === 3) { ctx.strokeStyle = FX.chrome(ctx, y - u * 5, y + u * 5); FX.flake(ctx, x + u * 0.5, y + u * 0.5, u * 5, u * 0.7); }
        });
        if (i === 0) this.cane(ctx, x + w - u * 1, y + h * 0.62, u * 12, u * 2.8);
      });
      this.deco(ctx, () => {
        ctx.fillStyle = FX.chrome(ctx, G.top, G.bottom);
        FX.spark(ctx, G.left - u * 0.5, G.top + (G.bottom - G.top) * 0.3, u * 5);
        ctx.fillStyle = FX.chrome(ctx, fy, H);
        FX.spark(ctx, G.left + u * 6, H - F * 0.16, F * 0.05);
        FX.spark(ctx, G.right - u * 6, H - F * 0.14, F * 0.07);
        FX.ball(ctx, G.left + u * 9, fy + F * 0.14, F * 0.045, 'chrome');
        FX.ball(ctx, G.right - u * 12, fy + F * 0.12, F * 0.04, 'holo');
      });
      // Merry XMAS! in chrome bubble letters
      const bub = z => `${z}px "Bagel Fat One", "Mochiy Pop One", sans-serif`;
      const maxW = (G.right - G.left) * 0.86;
      let lines = ['Merry XMAS!'], sz = FX.fit(ctx, bub, lines[0], Math.round(F * 0.4), maxW);
      if (sz < F * 0.27) { lines = ['Merry', 'XMAS!']; sz = Math.min(FX.fit(ctx, bub, 'XMAS!', Math.round(F * 0.29), maxW), FX.fit(ctx, bub, 'Merry', Math.round(F * 0.29), maxW)); }
      const lh = sz * 0.95, cy = fy + F * (lines.length > 1 ? 0.44 : 0.46), y0 = cy - (lines.length - 1) * lh / 2;
      ctx.font = bub(sz); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      lines.forEach((t, i) => {
        const y = y0 + i * lh;
        ctx.save();
        ctx.shadowColor = 'rgba(75,79,138,.5)'; ctx.shadowBlur = sz * 0.06; ctx.shadowOffsetY = sz * 0.05;
        ctx.lineWidth = sz * 0.13; ctx.strokeStyle = '#fff'; ctx.strokeText(t, W / 2, y);
        ctx.restore();
        ctx.fillStyle = FX.chrome(ctx, y - sz * 0.42, y + sz * 0.42); ctx.fillText(t, W / 2, y);
        ctx.lineWidth = Math.max(1, sz * 0.012); ctx.strokeStyle = 'rgba(90,100,125,.7)'; ctx.strokeText(t, W / 2, y);
      });
      ctx.font = `${Math.round(Math.max(14, F * 0.06))}px Silkscreen, monospace`; ctx.fillStyle = '#6c5bd6';
      FX.spaced(ctx, `♡ ${dateBits().ymd} ♡ XOXO`, W / 2, fy + F * 0.86, 0.12);
    },
    cane(ctx, x, y, len, lw) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.3);
      ctx.shadowColor = 'rgba(75,79,138,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
      const path = () => { ctx.beginPath(); ctx.moveTo(0, len); ctx.lineTo(0, len * 0.12); ctx.arc(-len * 0.2, len * 0.12, len * 0.2, 0, Math.PI, true); };
      ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = FX.chrome(ctx, 0, 0, -lw, lw); path(); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(255,111,177,.85)'; ctx.setLineDash([lw * 0.55, lw * 0.8]); path(); ctx.stroke();
      ctx.restore();
    },
  },
};
