/* Merry Puri ☆ — original sticker art (hand-written SVG, no external assets) */
'use strict';

function starPath(cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R;
    const a = rot + (i * Math.PI) / n;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy + Math.sin(a) * rad).toFixed(1) + ' ';
  }
  return d + 'Z';
}

const MASCOT_SVG = `
<ellipse cx="100" cy="232" rx="62" ry="7" fill="rgba(90,42,58,.12)"/>
<g stroke="#8b5a2b" stroke-width="6" stroke-linecap="round" fill="none">
  <path d="M44 160 L14 136"/><path d="M24 144 L16 128"/>
  <path d="M156 160 L186 136"/><path d="M176 144 L186 130"/>
</g>
<circle cx="100" cy="172" r="60" fill="#fff" stroke="#d6e9f7" stroke-width="5"/>
<circle cx="100" cy="94" r="47" fill="#fff" stroke="#d6e9f7" stroke-width="5"/>
<circle cx="100" cy="160" r="7" fill="#e8394d"/><circle cx="100" cy="184" r="7" fill="#1f9d55"/><circle cx="100" cy="208" r="7" fill="#e8394d"/>
<path d="M56 124 Q100 146 144 124 L146 138 Q100 160 54 138Z" fill="#e8394d"/>
<rect x="118" y="132" width="20" height="44" rx="7" fill="#e8394d"/>
<g fill="#fff" opacity=".85"><rect x="121" y="150" width="14" height="4" rx="2"/><rect x="121" y="160" width="14" height="4" rx="2"/></g>
<ellipse cx="83" cy="94" rx="6.5" ry="8.5" fill="#3a2a2a"/><ellipse cx="117" cy="94" rx="6.5" ry="8.5" fill="#3a2a2a"/>
<circle cx="85.5" cy="90.5" r="2.6" fill="#fff"/><circle cx="119.5" cy="90.5" r="2.6" fill="#fff"/>
<ellipse cx="70" cy="108" rx="9" ry="5.5" fill="#ffb3c7"/><ellipse cx="130" cy="108" rx="9" ry="5.5" fill="#ffb3c7"/>
<path d="M99 101 L114 105 L99 108Z" fill="#ff9f43"/>
<path d="M93 113 Q100 119 107 113" stroke="#3a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M54 68 C60 30 96 12 130 22 C152 29 164 46 170 64 L156 62 C150 50 142 44 132 45 C140 52 144 60 146 68Z" fill="#e8394d"/>
<path d="M70 58 C78 38 96 28 116 28" stroke="#ff7b8c" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="170" cy="66" r="12" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>
<rect x="46" y="58" width="108" height="20" rx="10" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>`;

function hatSVG(main, light) {
  return `
<path d="M28 128 C40 60 90 18 150 22 C186 25 204 52 200 92 C190 74 176 64 160 66 C176 84 180 104 176 128 Z" fill="${main}"/>
<path d="M58 112 C66 74 96 46 132 38" stroke="${light}" stroke-width="9" fill="none" stroke-linecap="round"/>
<circle cx="200" cy="96" r="17" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>
<rect x="14" y="118" width="178" height="40" rx="20" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>
<circle cx="50" cy="138" r="4" fill="#eef2f7"/><circle cx="100" cy="134" r="4" fill="#eef2f7"/><circle cx="150" cy="140" r="4" fill="#eef2f7"/>`;
}

const STICKER_DEFS = [
  { id: 'hat', w: 220, h: 170, svg: hatSVG('#e8394d', '#ff7b8c') },
  { id: 'elfhat', w: 220, h: 170, svg: hatSVG('#1f9d55', '#5fd08f') },
  { id: 'antlers', w: 300, h: 170, svg: `
<g stroke="#8b5a2b" stroke-width="16" stroke-linecap="round" fill="none">
  <path d="M112 158 C100 120 80 95 50 48"/><path d="M84 100 C60 100 40 92 22 70"/><path d="M66 74 C74 56 74 40 70 18"/>
  <path d="M188 158 C200 120 220 95 250 48"/><path d="M216 100 C240 100 260 92 278 70"/><path d="M234 74 C226 56 226 40 230 18"/>
</g>
<g stroke="#b07a45" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8">
  <path d="M106 140 C98 115 82 95 58 58"/><path d="M194 140 C202 115 218 95 242 58"/>
</g>
<ellipse cx="92" cy="150" rx="24" ry="12" transform="rotate(-28 92 150)" fill="#a8723f"/>
<ellipse cx="92" cy="150" rx="14" ry="6" transform="rotate(-28 92 150)" fill="#ffb3c7"/>
<ellipse cx="208" cy="150" rx="24" ry="12" transform="rotate(28 208 150)" fill="#a8723f"/>
<ellipse cx="208" cy="150" rx="14" ry="6" transform="rotate(28 208 150)" fill="#ffb3c7"/>` },
  { id: 'bow', w: 200, h: 155, svg: `
<path d="M95 78 L68 140 L86 133 L95 150 L104 82Z" fill="#c92a3e"/>
<path d="M105 78 L132 140 L114 133 L105 150 L96 82Z" fill="#c92a3e"/>
<path d="M100 70 C70 18 12 24 18 66 C24 106 76 96 100 70Z" fill="#e8394d"/>
<path d="M100 70 C130 18 188 24 182 66 C176 106 124 96 100 70Z" fill="#e8394d"/>
<path d="M40 52 C52 40 70 44 82 56" stroke="#ff8b9a" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M160 52 C148 40 130 44 118 56" stroke="#ff8b9a" stroke-width="7" fill="none" stroke-linecap="round"/>
<circle cx="100" cy="72" r="17" fill="#ff5f73"/><circle cx="95" cy="67" r="5" fill="#ffc2cb"/>` },
  { id: 'candy', w: 140, h: 230, svg: `
<path d="M45 215 L45 72 A35 35 0 0 1 115 72 L115 92" stroke="#b91c2e" stroke-width="38" fill="none" stroke-linecap="round"/>
<path d="M45 215 L45 72 A35 35 0 0 1 115 72 L115 92" stroke="#fff" stroke-width="30" fill="none" stroke-linecap="round"/>
<path d="M45 215 L45 72 A35 35 0 0 1 115 72 L115 92" stroke="#e8394d" stroke-width="30" fill="none" stroke-dasharray="14 16"/>
<path d="M38 200 L38 80" stroke="rgba(255,255,255,.55)" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'ornament', w: 160, h: 200, svg: `
<defs><clipPath id="oc"><circle cx="80" cy="118" r="72"/></clipPath></defs>
<path d="M80 10 C70 0 60 8 70 16" stroke="#d9a520" stroke-width="4" fill="none"/>
<rect x="62" y="16" width="36" height="28" rx="6" fill="#ffcf4a" stroke="#d9a520" stroke-width="3"/>
<circle cx="80" cy="118" r="72" fill="#ff6fa5"/>
<g clip-path="url(#oc)">
  <path d="M0 108 L20 92 L40 108 L60 92 L80 108 L100 92 L120 108 L140 92 L160 108" stroke="#fff" stroke-width="8" fill="none" stroke-linejoin="round"/>
  <path d="M0 140 L160 140" stroke="#ffcf4a" stroke-width="8"/>
  <circle cx="40" cy="166" r="6" fill="#fff"/><circle cx="80" cy="166" r="6" fill="#fff"/><circle cx="120" cy="166" r="6" fill="#fff"/>
</g>
<ellipse cx="50" cy="80" rx="12" ry="22" transform="rotate(35 50 80)" fill="rgba(255,255,255,.55)"/>` },
  { id: 'holly', w: 200, h: 150, svg: `
<path d="M100 75 C80 40 40 30 10 45 C25 55 22 70 35 75 C30 88 45 98 55 92 C62 105 80 102 100 75Z" fill="#1f9d55"/>
<path d="M100 75 C120 40 160 30 190 45 C175 55 178 70 165 75 C170 88 155 98 145 92 C138 105 120 102 100 75Z" fill="#2fbf6b"/>
<path d="M100 75 C72 62 46 52 20 48" stroke="#127a3f" stroke-width="3" fill="none"/>
<path d="M100 75 C128 62 154 52 180 48" stroke="#1a8a4a" stroke-width="3" fill="none"/>
<circle cx="90" cy="88" r="16" fill="#e8394d"/><circle cx="114" cy="90" r="16" fill="#e8394d"/><circle cx="102" cy="68" r="16" fill="#ff4d61"/>
<circle cx="85" cy="83" r="4.5" fill="#fff" opacity=".8"/><circle cx="109" cy="85" r="4.5" fill="#fff" opacity=".8"/><circle cx="97" cy="63" r="4.5" fill="#fff" opacity=".8"/>` },
  { id: 'ginger', w: 170, h: 190, svg: `
<g stroke="#c47a3d" stroke-width="28" stroke-linecap="round"><path d="M60 124 L32 138"/><path d="M110 124 L138 138"/><path d="M70 160 L62 176"/><path d="M100 160 L108 176"/></g>
<g stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"><path d="M26 130 q5 8 0 16"/><path d="M144 130 q-5 8 0 16"/><path d="M52 178 q10 5 20 0"/><path d="M98 178 q10 5 20 0"/></g>
<rect x="52" y="106" width="66" height="62" rx="28" fill="#c47a3d"/>
<circle cx="85" cy="66" r="56" fill="#c47a3d"/>
<circle cx="85" cy="66" r="47" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="9 9" stroke-linecap="round"/>
<ellipse cx="66" cy="68" rx="8.5" ry="11" fill="#3a2a2a"/><ellipse cx="104" cy="68" rx="8.5" ry="11" fill="#3a2a2a"/>
<circle cx="69.5" cy="63.5" r="3.4" fill="#fff"/><circle cx="107.5" cy="63.5" r="3.4" fill="#fff"/>
<circle cx="63" cy="73" r="1.6" fill="#fff"/><circle cx="101" cy="73" r="1.6" fill="#fff"/>
<ellipse cx="52" cy="86" rx="10" ry="6" fill="#ff9fb5"/><ellipse cx="118" cy="86" rx="10" ry="6" fill="#ff9fb5"/>
<path d="M78 85 Q81.5 90 85 85 Q88.5 90 92 85" stroke="#3a2a2a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M120 24 L104 13 L106 35Z M120 24 L136 13 L134 35Z" fill="#ff6fa5"/><circle cx="120" cy="24" r="6" fill="#ff8fb8"/>
<path d="M85 120 c-6 -7 -15 0 0 10 c15 -10 6 -17 0 -10z" fill="#e8394d"/>
<circle cx="85" cy="146" r="6" fill="#3ddc97"/>` },
  { id: 'santa', w: 200, h: 232, svg: `
<ellipse cx="76" cy="222" rx="19" ry="9" fill="#3a2a2a"/><ellipse cx="124" cy="222" rx="19" ry="9" fill="#3a2a2a"/>
<rect x="50" y="138" width="100" height="84" rx="40" fill="#e8394d"/>
<rect x="94" y="140" width="12" height="80" fill="#fff"/>
<rect x="50" y="180" width="100" height="14" fill="#3a2a2a"/>
<rect x="88" y="177" width="24" height="20" rx="3" fill="none" stroke="#ffcf4a" stroke-width="4"/>
<circle cx="48" cy="172" r="15" fill="#1f9d55"/><circle cx="152" cy="172" r="15" fill="#1f9d55"/>
<circle cx="100" cy="100" r="52" fill="#ffd9c2"/>
<g fill="#fff" stroke="#e8eef5" stroke-width="2"><circle cx="60" cy="120" r="20"/><circle cx="140" cy="120" r="20"/><circle cx="74" cy="140" r="22"/><circle cx="126" cy="140" r="22"/><circle cx="100" cy="150" r="24"/></g>
<g fill="#fff"><circle cx="64" cy="122" r="17"/><circle cx="136" cy="122" r="17"/><circle cx="78" cy="138" r="19"/><circle cx="122" cy="138" r="19"/><circle cx="100" cy="146" r="21"/></g>
<ellipse cx="87" cy="120" rx="15" ry="9" fill="#fff" stroke="#e6e6ee" stroke-width="2"/><ellipse cx="113" cy="120" rx="15" ry="9" fill="#fff" stroke="#e6e6ee" stroke-width="2"/>
<circle cx="100" cy="112" r="8" fill="#ffab91"/>
<path d="M72 100 Q80 91 88 100" stroke="#3a2a2a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<path d="M112 100 Q120 91 128 100" stroke="#3a2a2a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<ellipse cx="66" cy="112" rx="9" ry="5.5" fill="#ff9fb5"/><ellipse cx="134" cy="112" rx="9" ry="5.5" fill="#ff9fb5"/>
<path d="M48 72 C54 30 96 8 134 20 C158 28 170 50 174 74 L158 70 C152 56 144 50 134 50 C142 58 146 64 148 72Z" fill="#e8394d"/>
<path d="M66 60 C74 40 92 28 112 26" stroke="#ff7b8c" stroke-width="6" fill="none" stroke-linecap="round"/>
<rect x="42" y="62" width="116" height="24" rx="12" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>
<circle cx="174" cy="76" r="13" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>` },
  { id: 'reindeer', w: 200, h: 222, svg: `
<g stroke="#8b5a2b" stroke-width="10" stroke-linecap="round" fill="none">
  <path d="M72 58 C62 40 52 28 42 10"/><path d="M57 34 C46 34 36 30 26 22"/>
  <path d="M128 58 C138 40 148 28 158 10"/><path d="M143 34 C154 34 164 30 174 22"/>
</g>
<ellipse cx="42" cy="84" rx="23" ry="11" transform="rotate(-25 42 84)" fill="#a8723f"/>
<ellipse cx="44" cy="84" rx="13" ry="5" transform="rotate(-25 44 84)" fill="#ffb3c7"/>
<ellipse cx="158" cy="84" rx="23" ry="11" transform="rotate(25 158 84)" fill="#a8723f"/>
<ellipse cx="156" cy="84" rx="13" ry="5" transform="rotate(25 156 84)" fill="#ffb3c7"/>
<ellipse cx="100" cy="184" rx="44" ry="32" fill="#a8723f"/>
<ellipse cx="100" cy="190" rx="26" ry="20" fill="#ecd2ad"/>
<ellipse cx="74" cy="212" rx="14" ry="9" fill="#5e3b1c"/><ellipse cx="126" cy="212" rx="14" ry="9" fill="#5e3b1c"/>
<circle cx="100" cy="102" r="58" fill="#a8723f"/>
<ellipse cx="100" cy="130" rx="34" ry="24" fill="#ecd2ad"/>
<ellipse cx="78" cy="96" rx="8" ry="10" fill="#3a2a2a"/><ellipse cx="122" cy="96" rx="8" ry="10" fill="#3a2a2a"/>
<circle cx="81" cy="92" r="3.2" fill="#fff"/><circle cx="125" cy="92" r="3.2" fill="#fff"/>
<ellipse cx="64" cy="116" rx="9" ry="5.5" fill="#ff9fb5"/><ellipse cx="136" cy="116" rx="9" ry="5.5" fill="#ff9fb5"/>
<circle cx="100" cy="118" r="13" fill="#e8394d"/><circle cx="95.5" cy="113.5" r="4" fill="#fff" opacity=".8"/>
<path d="M92 137 Q100 145 108 137" stroke="#3a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M62 152 Q100 168 138 152 L138 163 Q100 179 62 163Z" fill="#1f9d55"/>
<circle cx="100" cy="172" r="9" fill="#ffcf4a" stroke="#f0a818" stroke-width="2.5"/><path d="M96 175 L104 175" stroke="#a0700c" stroke-width="2" stroke-linecap="round"/>` },
  { id: 'star', w: 200, h: 200, svg: `
<path d="${starPath(100, 106, 94, 44)}" fill="#ffcf4a" stroke="#f0a818" stroke-width="7" stroke-linejoin="round"/>
<circle cx="82" cy="104" r="7.5" fill="#3a2a2a"/><circle cx="118" cy="104" r="7.5" fill="#3a2a2a"/>
<circle cx="84.5" cy="101" r="2.6" fill="#fff"/><circle cx="120.5" cy="101" r="2.6" fill="#fff"/>
<path d="M92 118 Q100 126 108 118" stroke="#3a2a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<ellipse cx="68" cy="120" rx="9" ry="5" fill="#ff9fb5"/><ellipse cx="132" cy="120" rx="9" ry="5" fill="#ff9fb5"/>` },
  { id: 'tree', w: 180, h: 230, svg: `
<rect x="78" y="184" width="24" height="36" rx="5" fill="#8b5a2b"/>
<path d="M90 30 L150 112 L122 112 L170 190 L10 190 L58 112 L30 112Z" fill="#1f9d55" stroke="#127a3f" stroke-width="5" stroke-linejoin="round"/>
<path d="M52 128 Q92 148 130 122" stroke="#ffcf4a" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M30 174 Q92 194 152 164" stroke="#ffcf4a" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="90" cy="88" r="8" fill="#e8394d"/><circle cx="70" cy="150" r="8" fill="#ff6fa5"/><circle cx="114" cy="146" r="8" fill="#4fc3f7"/>
<circle cx="56" cy="178" r="8" fill="#e8394d"/><circle cx="128" cy="180" r="8" fill="#fff"/><circle cx="98" cy="168" r="8" fill="#ffcf4a"/>
<path d="${starPath(90, 28, 24, 11)}" fill="#ffcf4a" stroke="#f0a818" stroke-width="3" stroke-linejoin="round"/>` },
  { id: 'present', w: 180, h: 180, svg: `
<rect x="16" y="74" width="148" height="98" rx="10" fill="#e8394d"/>
<g fill="#fff" opacity=".85"><circle cx="40" cy="100" r="6"/><circle cx="140" cy="100" r="6"/><circle cx="50" cy="146" r="6"/><circle cx="130" cy="150" r="6"/></g>
<rect x="8" y="54" width="164" height="30" rx="8" fill="#ff5f73"/>
<rect x="78" y="54" width="24" height="118" fill="#ffcf4a"/>
<path d="M90 54 C62 8 26 30 52 54Z" fill="#ffcf4a" stroke="#f0a818" stroke-width="3"/>
<path d="M90 54 C118 8 154 30 128 54Z" fill="#ffcf4a" stroke="#f0a818" stroke-width="3"/>` },
  { id: 'snowflake', w: 200, h: 200, svg: (() => {
    const arm = 'M100 14 L100 186 M82 36 L100 54 L118 36 M82 164 L100 146 L118 164';
    const g = (c, w) => `<g stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none">` +
      [0, 60, 120].map(a => `<path d="${arm}" transform="rotate(${a} 100 100)"/>`).join('') + '</g>';
    return g('#7cc6f0', 14) + g('#fff', 6) + '<circle cx="100" cy="100" r="10" fill="#fff" stroke="#7cc6f0" stroke-width="4"/>';
  })() },
  { id: 'heart', w: 200, h: 180, svg: `
<path d="M100 168 C22 110 6 72 24 42 C44 10 84 14 100 44 C116 14 156 10 176 42 C194 72 178 110 100 168Z" fill="#ff6fa5" stroke="#fff" stroke-width="9"/>
<ellipse cx="58" cy="62" rx="13" ry="22" transform="rotate(-35 58 62)" fill="rgba(255,255,255,.6)"/>
<path d="${starPath(160, 140, 16, 5, 4)}" fill="#fff6b0"/>` },
  { id: 'blush', w: 170, h: 80, svg: `
<ellipse cx="85" cy="40" rx="78" ry="32" fill="#ff8fb1" opacity=".75"/>
<g stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M50 52 L62 26"/><path d="M78 54 L90 28"/><path d="M106 54 L118 28"/></g>` },
  { id: 'sparkle', w: 200, h: 200, svg: `
<path d="${starPath(84, 92, 78, 14, 4)}" fill="#fff6b0" stroke="#ffcf4a" stroke-width="4" stroke-linejoin="round"/>
<path d="${starPath(160, 42, 34, 7, 4)}" fill="#fff" stroke="#ffcf4a" stroke-width="3" stroke-linejoin="round"/>
<path d="${starPath(158, 160, 24, 5, 4)}" fill="#fff" stroke="#ff9fb5" stroke-width="3" stroke-linejoin="round"/>` },
  { id: 'snowman', w: 200, h: 240, svg: MASCOT_SVG },
  { id: 'mitten', w: 160, h: 200, svg: `
<path d="M40 150 L36 70 C34 30 64 14 88 18 C118 22 128 48 124 86 L122 100 C132 84 154 88 150 110 C146 130 130 140 122 150Z" fill="#3ddc97" stroke="#1f9d55" stroke-width="5" stroke-linejoin="round"/>
<g fill="#fff"><path d="${starPath(76, 80, 16, 6)}"/><circle cx="56" cy="118" r="5"/><circle cx="98" cy="122" r="5"/></g>
<rect x="30" y="146" width="100" height="40" rx="18" fill="#fff" stroke="#e6e6ee" stroke-width="4"/>` },
];

const EMOJI_STAMPS = ['🎅', '🤶', '🦌', '⛄', '🎄', '🎁', '🔔', '🕯️', '🧦', '🍪', '🥛', '⭐', '✨', '❄️', '💖', '🎀', '🍰', '🧸', '🐻‍❄️', '🍓', '😻', '🥰', '😜', '👑'];

const WORD_STAMPS = [
  { text: 'Merry Xmas!', color: '#e8394d' },
  { text: 'メリクリ☆', color: '#ff5fa2' },
  { text: 'HO HO HO', color: '#1f9d55' },
  { text: '2026', color: '#f0a818' },
  { text: 'LOVE ♡', color: '#ff5fa2' },
  { text: 'Family ♡', color: '#e8394d' },
  { text: 'Best Xmas Ever', color: '#3b5bdb' },
  { text: 'Noël', color: '#9b5de5' },
  { text: 'Kawaii♡', color: '#ff5fa2' },
  { text: 'Merry & Bright', color: '#1f9d55' },
  { text: "Santa's Fav ☆", color: '#e8394d' },
  { text: 'さいこう!', color: '#9b5de5' },
];

/* Preload sticker images */
const STICKERS = {};
const stickersReady = Promise.all(STICKER_DEFS.map(def => new Promise(res => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${def.w}" height="${def.h}" viewBox="0 0 ${def.w} ${def.h}">${def.svg}</svg>`;
  const img = new Image();
  img.onload = () => res();
  img.onerror = () => res();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  STICKERS[def.id] = { ...def, img, url: img.src };
})));
