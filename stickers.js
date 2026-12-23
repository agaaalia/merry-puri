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

/* ---- helpers for the new stickers ---- */
function kface(cx, cy, s = 1, mouth = 'w') {
  const ex = 15 * s;
  const m = mouth === 'w'
    ? `<path d="M${cx - 6 * s} ${cy + 9 * s} Q${cx - 3 * s} ${cy + 13 * s} ${cx} ${cy + 9 * s} Q${cx + 3 * s} ${cy + 13 * s} ${cx + 6 * s} ${cy + 9 * s}" stroke="#3a2a2a" stroke-width="${2.6 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="M${cx - 6 * s} ${cy + 9 * s} Q${cx} ${cy + 16 * s} ${cx + 6 * s} ${cy + 9 * s}" stroke="#3a2a2a" stroke-width="${2.6 * s}" fill="none" stroke-linecap="round"/>`;
  return `<ellipse cx="${cx - ex}" cy="${cy}" rx="${5.5 * s}" ry="${7 * s}" fill="#3a2a2a"/><ellipse cx="${cx + ex}" cy="${cy}" rx="${5.5 * s}" ry="${7 * s}" fill="#3a2a2a"/>
<circle cx="${cx - ex + 2 * s}" cy="${cy - 2.6 * s}" r="${2.3 * s}" fill="#fff"/><circle cx="${cx + ex + 2 * s}" cy="${cy - 2.6 * s}" r="${2.3 * s}" fill="#fff"/>
<ellipse cx="${cx - 27 * s}" cy="${cy + 10 * s}" rx="${7.5 * s}" ry="${4.5 * s}" fill="#ff9fb5" opacity=".9"/><ellipse cx="${cx + 27 * s}" cy="${cy + 10 * s}" rx="${7.5 * s}" ry="${4.5 * s}" fill="#ff9fb5" opacity=".9"/>${m}`;
}
function heartPath(cx, cy, s) {
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.5} ${cy} ${cx - s * 0.9} ${cy - s * 1.05} ${cx} ${cy - s * 0.35} C${cx + s * 0.9} ${cy - s * 1.05} ${cx + s * 1.5} ${cy} ${cx} ${cy + s * 0.9}Z`;
}
function bowSVG(main, dark, light) {
  return `
<path d="M95 78 L68 140 L86 133 L95 150 L104 82Z" fill="${dark}"/>
<path d="M105 78 L132 140 L114 133 L105 150 L96 82Z" fill="${dark}"/>
<path d="M100 70 C70 18 12 24 18 66 C24 106 76 96 100 70Z" fill="${main}"/>
<path d="M100 70 C130 18 188 24 182 66 C176 106 124 96 100 70Z" fill="${main}"/>
<path d="M40 52 C52 40 70 44 82 56" stroke="${light}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M160 52 C148 40 130 44 118 56" stroke="${light}" stroke-width="7" fill="none" stroke-linecap="round"/>
<circle cx="100" cy="72" r="17" fill="${dark}"/><circle cx="95" cy="67" r="5" fill="${light}"/>`;
}
const JP = 'Hiragino Maru Gothic ProN, Hiragino Sans, Yu Gothic, Meiryo, sans-serif';

const NEW_STICKERS = [
  /* ---------- kawaii ---------- */
  { id: 'catears', cat: 'kawaii', w: 240, h: 130, svg: `
<path d="M28 122 Q120 58 212 122" stroke="#ff8fb8" stroke-width="14" fill="none" stroke-linecap="round"/>
<path d="M44 106 L56 16 L112 80Z" fill="#4a3a3a" stroke-linejoin="round"/><path d="M58 92 L64 42 L96 76Z" fill="#ff9fc0"/>
<path d="M196 106 L184 16 L128 80Z" fill="#4a3a3a"/><path d="M182 92 L176 42 L144 76Z" fill="#ff9fc0"/>` },
  { id: 'bunnyears', cat: 'kawaii', w: 220, h: 200, svg: `
<ellipse cx="75" cy="86" rx="27" ry="76" transform="rotate(-12 75 86)" fill="#fff" stroke="#f1d6e0" stroke-width="5"/>
<ellipse cx="75" cy="92" rx="13" ry="54" transform="rotate(-12 75 92)" fill="#ffb3cf"/>
<ellipse cx="145" cy="86" rx="27" ry="76" transform="rotate(12 145 86)" fill="#fff" stroke="#f1d6e0" stroke-width="5"/>
<ellipse cx="145" cy="92" rx="13" ry="54" transform="rotate(12 145 92)" fill="#ffb3cf"/>
<path d="M28 192 Q110 132 192 192" stroke="#ff8fb8" stroke-width="14" fill="none" stroke-linecap="round"/>` },
  { id: 'tiara', cat: 'kawaii', w: 220, h: 130, svg: `
<path d="M20 110 L40 40 L75 86 L110 18 L145 86 L180 40 L200 110Z" fill="#ffd95e" stroke="#e8b020" stroke-width="5" stroke-linejoin="round"/>
<rect x="16" y="100" width="188" height="24" rx="12" fill="#ffcf4a" stroke="#e8b020" stroke-width="4"/>
<circle cx="40" cy="38" r="8" fill="#fff"/><circle cx="110" cy="16" r="9" fill="#fff"/><circle cx="180" cy="38" r="8" fill="#fff"/>
<path d="${heartPath(110, 66, 16)}" fill="#ff6fa5"/><circle cx="64" cy="84" r="7" fill="#7cc6f0"/><circle cx="156" cy="84" r="7" fill="#7cc6f0"/>
<g fill="#ff8fb8"><circle cx="50" cy="112" r="4"/><circle cx="85" cy="112" r="4"/><circle cx="135" cy="112" r="4"/><circle cx="170" cy="112" r="4"/></g>` },
  { id: 'heartglasses', cat: 'kawaii', w: 260, h: 110, svg: `
<path d="M112 46 Q130 32 148 46" stroke="#c2185b" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M6 40 L26 42" stroke="#c2185b" stroke-width="8" stroke-linecap="round"/><path d="M254 40 L234 42" stroke="#c2185b" stroke-width="8" stroke-linecap="round"/>
<path d="${heartPath(70, 58, 46)}" fill="#ff4f9a" stroke="#c2185b" stroke-width="7" stroke-linejoin="round"/>
<path d="${heartPath(190, 58, 46)}" fill="#ff4f9a" stroke="#c2185b" stroke-width="7" stroke-linejoin="round"/>
<ellipse cx="50" cy="44" rx="9" ry="14" transform="rotate(-30 50 44)" fill="rgba(255,255,255,.6)"/><ellipse cx="170" cy="44" rx="9" ry="14" transform="rotate(-30 170 44)" fill="rgba(255,255,255,.6)"/>` },
  { id: 'bowpink', cat: 'kawaii', w: 200, h: 155, svg: bowSVG('#ffb3cf', '#ff8fb8', '#ffe0ec') },
  { id: 'bowlilac', cat: 'kawaii', w: 200, h: 155, svg: bowSVG('#c9b3ff', '#a98bf0', '#ece4ff') },
  { id: 'onigiri', cat: 'kawaii', w: 180, h: 170, svg: `
<path d="M90 10 C122 10 172 100 170 130 C168 160 140 164 90 164 C40 164 12 160 10 130 C8 100 58 10 90 10Z" fill="#fff" stroke="#e3e6ea" stroke-width="4"/>
<rect x="56" y="114" width="68" height="52" rx="6" fill="#2b4a3a"/>
${kface(90, 82, 1.1)}` },
  { id: 'dango', cat: 'kawaii', w: 120, h: 232, svg: `
<rect x="56" y="10" width="8" height="216" rx="4" fill="#d9a066"/>
<circle cx="60" cy="50" r="36" fill="#ffb3cf"/><circle cx="60" cy="118" r="36" fill="#fff" stroke="#efe6ea" stroke-width="3"/><circle cx="60" cy="186" r="36" fill="#a8e6a1"/>
${kface(60, 48, 0.75, 's')}${kface(60, 116, 0.75)}${kface(60, 184, 0.75, 's')}` },
  { id: 'shortcake', cat: 'kawaii', w: 200, h: 180, svg: `
<path d="M18 84 L182 52 L182 152 L18 172Z" fill="#fff6e8" stroke="#f3d9b8" stroke-width="3" stroke-linejoin="round"/>
<path d="M18 116 L182 92 L182 110 L18 134Z" fill="#ffe0a3"/>
<g fill="#ff5f73"><circle cx="50" cy="124" r="7"/><circle cx="100" cy="116" r="7"/><circle cx="150" cy="108" r="7"/></g>
<path d="M18 84 L182 52 L182 64 L18 96Z" fill="#fff"/>
<g fill="#fff" stroke="#f3e3cf" stroke-width="2"><circle cx="44" cy="80" r="13"/><circle cx="100" cy="68" r="13"/><circle cx="156" cy="58" r="13"/></g>
<path d="M100 54 C82 38 86 14 100 22 C114 14 118 38 100 54Z" fill="#e8394d"/>
<path d="M92 20 L100 12 L108 20 L100 25Z" fill="#2fbf6b"/>
<g fill="#ffe08a"><circle cx="96" cy="34" r="1.6"/><circle cx="104" cy="40" r="1.6"/><circle cx="98" cy="44" r="1.6"/></g>
${kface(96, 140, 0.9)}` },
  { id: 'neko', cat: 'kawaii', w: 200, h: 180, svg: `
<path d="M28 84 L40 10 L96 52Z" fill="#fff" stroke="#e0d6dc" stroke-width="4" stroke-linejoin="round"/><path d="M44 64 L50 32 L78 52Z" fill="#ffb3cf"/>
<path d="M172 84 L160 10 L104 52Z" fill="#fff" stroke="#e0d6dc" stroke-width="4" stroke-linejoin="round"/><path d="M156 64 L150 32 L122 52Z" fill="#ffb3cf"/>
<ellipse cx="100" cy="106" rx="86" ry="68" fill="#fff" stroke="#e0d6dc" stroke-width="4"/>
<g stroke="#c9bfc5" stroke-width="3" stroke-linecap="round"><path d="M20 108 L50 112"/><path d="M22 124 L50 120"/><path d="M180 108 L150 112"/><path d="M178 124 L150 120"/></g>
${kface(100, 100, 1.25)}<path d="M96 104 L104 104 L100 109Z" fill="#ff8fb8"/>` },
  { id: 'shiba', cat: 'kawaii', w: 200, h: 186, svg: `
<path d="M30 80 L44 12 L94 50Z" fill="#e8964a" stroke-linejoin="round"/><path d="M44 64 L52 32 L78 52Z" fill="#fff4e2"/>
<path d="M170 80 L156 12 L106 50Z" fill="#e8964a"/><path d="M156 64 L148 32 L122 52Z" fill="#fff4e2"/>
<ellipse cx="100" cy="108" rx="84" ry="68" fill="#e8964a"/>
<path d="M30 124 Q100 196 170 124 Q156 98 100 116 Q44 98 30 124Z" fill="#fff4e2"/>
<circle cx="74" cy="80" r="6" fill="#fff4e2"/><circle cx="126" cy="80" r="6" fill="#fff4e2"/>
${kface(100, 98, 1.15, 's')}<ellipse cx="100" cy="118" rx="8" ry="5.5" fill="#3a2a2a"/>` },
  { id: 'panda', cat: 'kawaii', w: 200, h: 180, svg: `
<circle cx="44" cy="44" r="28" fill="#3a3a44"/><circle cx="156" cy="44" r="28" fill="#3a3a44"/>
<ellipse cx="100" cy="104" rx="86" ry="70" fill="#fff" stroke="#e6e6ee" stroke-width="4"/>
<ellipse cx="68" cy="96" rx="20" ry="26" transform="rotate(30 68 96)" fill="#3a3a44"/><ellipse cx="132" cy="96" rx="20" ry="26" transform="rotate(-30 132 96)" fill="#3a3a44"/>
<circle cx="71" cy="94" r="7" fill="#fff"/><circle cx="129" cy="94" r="7" fill="#fff"/><circle cx="72" cy="95" r="4" fill="#3a3a44"/><circle cx="128" cy="95" r="4" fill="#3a3a44"/>
<ellipse cx="100" cy="120" rx="9" ry="6" fill="#3a3a44"/>
<path d="M92 130 Q96 136 100 130 Q104 136 108 130" stroke="#3a3a44" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="124" rx="10" ry="6" fill="#ff9fb5"/><ellipse cx="150" cy="124" rx="10" ry="6" fill="#ff9fb5"/>` },
  { id: 'sakura', cat: 'kawaii', w: 200, h: 200, svg: `
${[0, 72, 144, 216, 288].map(a => `<path d="M100 100 C66 72 70 28 92 15 L100 27 L108 15 C130 28 134 72 100 100Z" transform="rotate(${a} 100 100)" fill="#ffc1d9" stroke="#ff8fb8" stroke-width="3" stroke-linejoin="round"/>`).join('')}
<circle cx="100" cy="100" r="16" fill="#fff0a8"/>
${[0, 72, 144, 216, 288].map(a => `<circle cx="100" cy="76" r="3.5" fill="#ff6fa5" transform="rotate(${a + 36} 100 100)"/>`).join('')}` },
  { id: 'chu', cat: 'kawaii', w: 220, h: 170, svg: `
<path d="M40 150 L60 112 L84 126Z" fill="#ff6fa5"/>
<ellipse cx="114" cy="78" rx="100" ry="66" fill="#ff6fa5" stroke="#fff" stroke-width="7"/>
<text x="114" y="98" text-anchor="middle" font-family="${JP}" font-weight="800" font-size="58" textLength="150" lengthAdjust="spacingAndGlyphs" fill="#fff">ちゅ♡</text>` },
  { id: 'kawaii', cat: 'kawaii', w: 240, h: 160, svg: `
<path d="M190 148 L176 108 L152 122Z" fill="#fff" stroke="#ff8fb8" stroke-width="5" stroke-linejoin="round"/>
<rect x="10" y="12" width="220" height="110" rx="55" fill="#fff" stroke="#ff8fb8" stroke-width="6"/>
<text x="120" y="84" text-anchor="middle" font-family="${JP}" font-weight="800" font-size="44" textLength="176" lengthAdjust="spacingAndGlyphs" fill="#ff5fa2">かわいい</text>
<path d="${starPath(30, 22, 14, 4, 4)}" fill="#ffcf4a"/>` },
  { id: 'kirakira', cat: 'kawaii', w: 220, h: 140, svg: `
<text x="110" y="90" text-anchor="middle" font-family="${JP}" font-weight="800" font-size="52" textLength="176" lengthAdjust="spacingAndGlyphs" fill="#fff6b0" stroke="#ffb300" stroke-width="10" paint-order="stroke" stroke-linejoin="round">キラキラ</text>
<path d="${starPath(20, 30, 18, 4, 4)}" fill="#ffcf4a"/><path d="${starPath(200, 112, 16, 4, 4)}" fill="#ff8fb8"/>` },

  /* ---------- festive ---------- */
  { id: 'wreath', cat: 'festive', w: 200, h: 210, svg: `
${Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return `<circle cx="${(100 + Math.cos(a) * 66).toFixed(1)}" cy="${(96 + Math.sin(a) * 66).toFixed(1)}" r="26" fill="${i % 2 ? '#1f9d55' : '#2fbf6b'}"/>`; }).join('')}
${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + 0.3; return `<circle cx="${(100 + Math.cos(a) * 70).toFixed(1)}" cy="${(96 + Math.sin(a) * 70).toFixed(1)}" r="7" fill="${i % 3 ? '#e8394d' : '#ffcf4a'}"/>`; }).join('')}
<g transform="translate(52 112) scale(.48)">${bowSVG('#e8394d', '#c92a3e', '#ff8b9a')}</g>` },
  { id: 'bells', cat: 'festive', w: 200, h: 190, svg: `
${[[68, -18], [132, 18]].map(([x, r]) => `<g transform="translate(${x} 104) rotate(${r})"><circle cx="0" cy="44" r="11" fill="#d9a520"/>
<path d="M0 -54 C-32 -54 -38 -12 -42 20 L-54 36 L54 36 L42 20 C38 -12 32 -54 0 -54Z" fill="#ffcf4a" stroke="#e0a516" stroke-width="5" stroke-linejoin="round"/>
<path d="M-20 -30 C-24 -10 -26 6 -28 18" stroke="#fff3b8" stroke-width="7" fill="none" stroke-linecap="round"/></g>`).join('')}
<g transform="translate(55 6) scale(.45)">${bowSVG('#e8394d', '#c92a3e', '#ff8b9a')}</g>` },
  { id: 'stocking', cat: 'festive', w: 150, h: 200, svg: `
<path d="M40 44 L112 44 L112 124 C112 156 90 182 58 184 C28 186 10 168 12 150 C14 132 28 126 40 118Z" fill="#e8394d" stroke-linejoin="round"/>
<path d="M12 150 C14 132 28 126 40 120 C46 140 40 168 32 182 C18 178 11 165 12 150Z" fill="#fff" opacity=".9"/>
<g fill="#fff" opacity=".85"><path d="${starPath(76, 90, 10, 4)}"/><path d="${starPath(92, 130, 8, 3)}"/><circle cx="62" cy="114" r="4"/></g>
<rect x="30" y="20" width="92" height="36" rx="14" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>
<path d="M112 26 C130 10 140 24 124 34" stroke="#1f9d55" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  { id: 'cocoa', cat: 'festive', w: 190, h: 190, svg: `
<g stroke="#e6e2ea" stroke-width="6" fill="none" stroke-linecap="round"><path d="M62 44 q-10 -12 0 -24 q10 -12 0 -24"/><path d="M92 44 q-10 -12 0 -24 q10 -12 0 -24"/><path d="M122 44 q-10 -12 0 -24 q10 -12 0 -24"/></g>
<path d="M146 88 C182 88 182 144 146 144" stroke="#ff8fb8" stroke-width="16" fill="none" stroke-linecap="round"/>
<rect x="30" y="64" width="120" height="112" rx="24" fill="#ffb3cf"/>
<ellipse cx="90" cy="68" rx="58" ry="14" fill="#8b5a2b"/>
<g fill="#fff" stroke="#efe6ea" stroke-width="2"><rect x="58" y="54" width="18" height="16" rx="5" transform="rotate(-12 67 62)"/><rect x="84" y="52" width="18" height="16" rx="5" transform="rotate(10 93 60)"/><rect x="108" y="56" width="16" height="14" rx="5"/></g>
${kface(90, 118, 1.05)}` },
  { id: 'penguin', cat: 'festive', w: 180, h: 214, svg: `
<ellipse cx="62" cy="204" rx="20" ry="8" fill="#ff9f43"/><ellipse cx="118" cy="204" rx="20" ry="8" fill="#ff9f43"/>
<ellipse cx="90" cy="124" rx="72" ry="82" fill="#2f3a56"/>
<ellipse cx="90" cy="142" rx="50" ry="60" fill="#fff"/>
<ellipse cx="90" cy="96" rx="50" ry="40" fill="#fff"/>
${kface(90, 92, 1)}<path d="M82 104 L98 104 L90 114Z" fill="#ff9f43"/>
<path d="M40 124 Q90 144 140 124 L140 138 Q90 158 40 138Z" fill="#e8394d"/><rect x="112" y="134" width="18" height="40" rx="6" fill="#e8394d"/>
<path d="M40 56 Q90 -6 140 56Z" fill="#e8394d"/><rect x="34" y="48" width="112" height="20" rx="10" fill="#fff" stroke="#e6e6ee" stroke-width="3"/><circle cx="90" cy="18" r="12" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>` },
  { id: 'polarbear', cat: 'festive', w: 200, h: 200, svg: `
<circle cx="50" cy="72" r="22" fill="#fff" stroke="#e1e8ef" stroke-width="4"/><circle cx="150" cy="72" r="22" fill="#fff" stroke="#e1e8ef" stroke-width="4"/>
<ellipse cx="100" cy="124" rx="80" ry="68" fill="#fff" stroke="#e1e8ef" stroke-width="4"/>
<ellipse cx="100" cy="146" rx="30" ry="22" fill="#f4ede4"/><ellipse cx="100" cy="136" rx="9" ry="6.5" fill="#3a2a2a"/>
${kface(100, 114, 1.05, 's')}
<path d="M56 76 C64 30 110 8 150 30 C166 40 172 56 174 70 L158 66 C152 56 144 50 136 52 C142 60 144 66 146 74Z" fill="#e8394d"/>
<rect x="48" y="66" width="104" height="22" rx="11" fill="#fff" stroke="#e6e6ee" stroke-width="3"/><circle cx="174" cy="72" r="12" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>` },
  { id: 'candle', cat: 'festive', w: 120, h: 230, svg: `
<circle cx="60" cy="48" r="36" fill="rgba(255,207,74,.28)"/>
<path d="M60 14 C74 36 76 54 60 72 C44 54 46 36 60 14Z" fill="#ffcf4a"/><path d="M60 38 C66 48 66 58 60 66 C54 58 54 48 60 38Z" fill="#ff9f43"/>
<path d="M60 72 L60 84" stroke="#3a2a2a" stroke-width="3"/>
<rect x="38" y="84" width="44" height="126" rx="8" fill="#e8394d"/>
<path d="M38 96 Q38 84 46 84 L74 84 Q82 84 82 96 L82 108 Q76 116 72 106 Q66 124 60 106 Q52 118 48 104 Q42 112 38 104Z" fill="#ff7b8c"/>
<path d="M30 212 C12 200 22 186 42 196 M90 212 C108 200 98 186 78 196" stroke="#1f9d55" stroke-width="10" fill="none" stroke-linecap="round"/>
<circle cx="56" cy="210" r="7" fill="#c92a3e"/><circle cx="66" cy="212" r="7" fill="#e8394d"/>` },
  { id: 'lights', cat: 'festive', w: 300, h: 110, svg: `
<path d="M0 30 Q50 70 100 30 T200 30 T300 30" stroke="#1f5c3a" stroke-width="5" fill="none"/>
${[[50, 50, '#e8394d'], [100, 30, '#ffcf4a'], [150, 10, '#3ddc97'], [200, 30, '#4fc3f7'], [250, 50, '#ff6fa5']].map(([x, y, c]) =>
    `<rect x="${x - 7}" y="${y - 2}" width="14" height="12" rx="3" fill="#2f4f3f"/><ellipse cx="${x}" cy="${y + 30}" rx="13" ry="21" fill="${c}"/><ellipse cx="${x - 4}" cy="${y + 24}" rx="4" ry="7" fill="rgba(255,255,255,.6)"/>`).join('')}` },
  { id: 'snowglobe', cat: 'festive', w: 180, h: 210, svg: `
<defs><clipPath id="gl"><circle cx="90" cy="86" r="70"/></clipPath></defs>
<path d="M38 160 L142 160 L158 202 L22 202Z" fill="#c47a3d"/><rect x="32" y="150" width="116" height="18" rx="7" fill="#e8394d"/>
<circle cx="90" cy="86" r="70" fill="#d6efff"/>
<g clip-path="url(#gl)">
  <ellipse cx="90" cy="150" rx="90" ry="34" fill="#fff"/>
  <path d="M90 52 L122 118 L58 118Z" fill="#1f9d55"/><rect x="84" y="118" width="12" height="14" fill="#8b5a2b"/>
  <path d="${starPath(90, 50, 10, 4)}" fill="#ffcf4a"/>
  <g fill="#fff"><circle cx="40" cy="60" r="4"/><circle cx="130" cy="44" r="4"/><circle cx="60" cy="30" r="3"/><circle cx="140" cy="90" r="3"/><circle cx="36" cy="100" r="3"/><circle cx="112" cy="70" r="3"/></g>
</g>
<circle cx="90" cy="86" r="70" fill="none" stroke="#bfe0f7" stroke-width="6"/>
<path d="M44 58 A54 54 0 0 1 82 28" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>` },
  { id: 'mistletoe', cat: 'festive', w: 170, h: 200, svg: `
<path d="M85 0 L85 60" stroke="#e8394d" stroke-width="5"/>
<g fill="#2fbf6b"><ellipse cx="55" cy="120" rx="18" ry="44" transform="rotate(-40 55 120)"/><ellipse cx="115" cy="120" rx="18" ry="44" transform="rotate(40 115 120)"/></g>
<g fill="#1f9d55"><ellipse cx="66" cy="150" rx="15" ry="38" transform="rotate(-15 66 150)"/><ellipse cx="104" cy="150" rx="15" ry="38" transform="rotate(15 104 150)"/></g>
<g fill="#fff" stroke="#dfe8e2" stroke-width="2"><circle cx="78" cy="98" r="11"/><circle cx="94" cy="98" r="11"/><circle cx="86" cy="112" r="11"/></g>
<g transform="translate(48 40) scale(.38)">${bowSVG('#e8394d', '#c92a3e', '#ff8b9a')}</g>` },
  { id: 'cookie', cat: 'festive', w: 190, h: 190, svg: `
<path d="${starPath(95, 100, 90, 46)}" fill="#f3c98b" stroke="#d9a066" stroke-width="6" stroke-linejoin="round"/>
<path d="${starPath(95, 100, 74, 38)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="10 8" stroke-linejoin="round" stroke-linecap="round"/>
<g fill="#ff6fa5"><circle cx="60" cy="88" r="3"/><circle cx="130" cy="84" r="3"/></g><g fill="#3ddc97"><circle cx="70" cy="140" r="3"/><circle cx="124" cy="140" r="3"/></g>
${kface(95, 100, 1)}` },
];

STICKER_DEFS.push(...NEW_STICKERS);
const KAWAII_IDS = new Set(['blush', 'sparkle', 'heart', 'star', 'snowman']);
STICKER_DEFS.forEach(d => { d.cat = d.cat || (KAWAII_IDS.has(d.id) ? 'kawaii' : 'festive'); });


/* ---------- vintage: Christmas postage stamps + rubber ink stamps ---------- */
const VINTAGE_STICKERS = (() => {
  const SERIF = "Georgia, 'Times New Roman', serif", TYPE = "'American Typewriter', 'Courier New', Courier, monospace";
  const art = (id, cx, cy, size) => {
    const d = STICKER_DEFS.find(x => x.id === id); if (!d) return '';
    const s = size / Math.max(d.w, d.h);
    return `<g filter="url(#aged)"><g transform="translate(${(cx - d.w * s / 2).toFixed(1)} ${(cy - d.h * s / 2).toFixed(1)}) scale(${s.toFixed(4)})">${d.svg}</g></g>`;
  };
  const AGED = `<filter id="aged" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values="0.62 0.28 0.08 0 0.04  0.16 0.68 0.1 0 0.02  0.1 0.2 0.52 0 0.02  0 0 0 1 0"/></filter>`;
  const PAPER = `<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0.9 -0.35"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
  // ink that skips a little, like a real rubber stamp
  const INK = (seed = 3) => `<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.2 3.25" result="holes"/><feComposite in="SourceGraphic" in2="holes" operator="in"/></filter>`;

  const fitSize = (t, room, max) => Math.min(max, room / (t.length * 0.74)).toFixed(1);
  function postage({ id, w = 170, h = 214, bg, ink, artId, top, band, value, cancel = false }) {
    let holes = '';
    const r = 6.2, step = 15.5;
    for (let x = step / 2; x < w; x += step) holes += `<circle cx="${x.toFixed(1)}" cy="0" r="${r}"/><circle cx="${x.toFixed(1)}" cy="${h}" r="${r}"/>`;
    for (let y = step / 2; y < h; y += step) holes += `<circle cx="0" cy="${y.toFixed(1)}" r="${r}"/><circle cx="${w}" cy="${y.toFixed(1)}" r="${r}"/>`;
    const waves = cancel ? `<g filter="url(#ink)" opacity=".72" fill="none" stroke="#2f3550" stroke-width="3.2">${[0, 1, 2, 3, 4].map(k => {
      const y = 52 + k * 11; let d = `M ${w * 0.6} ${y}`; for (let x = w * 0.6; x <= w + 6; x += 9) d += ` Q ${x + 4.5} ${y + (Math.floor(x / 9) % 2 ? -5 : 5)} ${x + 9} ${y}`; return `<path d="${d}"/>`;
    }).join('')}</g>` : '';
    return { id, cat: 'vintage', w, h, svg: `
<defs>${AGED}${PAPER}${INK(11)}<mask id="perf"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>
<g mask="url(#perf)">
  <rect width="${w}" height="${h}" fill="#fbf3e1"/>
  <rect x="13" y="13" width="${w - 26}" height="${h - 26}" fill="${bg}" stroke="${ink}" stroke-width="3"/>
  <rect x="18" y="18" width="${w - 36}" height="${h - 36}" fill="none" stroke="${ink}" stroke-width="1" opacity=".6"/>
  ${art(artId, w / 2, h * 0.47, w * 0.6)}
  <text x="${w / 2}" y="36" text-anchor="middle" font-family="${SERIF}" font-size="${fitSize(top, w - 44, 12.5)}" font-weight="700" letter-spacing="1.2" fill="${ink}">${top}</text>
  <rect x="13" y="${h - 50}" width="${w - 26}" height="24" fill="${ink}"/>
  <text x="${w / 2}" y="${h - 33}" text-anchor="middle" font-family="${SERIF}" font-size="${fitSize(band, w - 44, 12.5)}" font-weight="700" letter-spacing="1" fill="#fbf3e1">${band}</text>
  <text x="${w - 24}" y="${h - 58}" text-anchor="end" font-family="${SERIF}" font-size="17" font-weight="700" fill="${ink}">${value}</text>
  <rect width="${w}" height="${h}" filter="url(#grain)" opacity=".5"/>
</g>
${waves}` };
  }

  const today = new Date(), MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][today.getMonth()];
  const arcText = (pid, cx, cy, rr, top, text, size, color, font = SERIF) => {
    const d = top ? `M ${cx - rr} ${cy} A ${rr} ${rr} 0 0 1 ${cx + rr} ${cy}` : `M ${cx - rr} ${cy} A ${rr} ${rr} 0 0 0 ${cx + rr} ${cy}`;
    return `<path id="${pid}" d="${d}" fill="none"/><text font-family="${font}" font-size="${size}" font-weight="700" letter-spacing="2" fill="${color}"><textPath href="#${pid}" startOffset="50%" text-anchor="middle">${text}</textPath></text>`;
  };

  return [
    postage({ id: 'p_tree', bg: '#e6dcbc', ink: '#2f5d46', artId: 'tree', top: 'CHRISTMAS', band: 'NOËL · ' + today.getFullYear(), value: '5¢' }),
    postage({ id: 'p_santa', bg: '#f0d9c2', ink: '#a8323a', artId: 'santa', top: 'NORTH POLE POST', band: "SEASON'S GREETINGS", value: '25¢', cancel: true }),
    postage({ id: 'p_reindeer', bg: '#d6e2e3', ink: '#27416a', artId: 'reindeer', top: 'VIA SLEIGH', band: 'AIR MAIL', value: '10¢' }),
    postage({ id: 'p_snowman', bg: '#e2ebea', ink: '#2c5f6b', artId: 'snowman', top: 'WINTER MAIL', band: 'JOY · PEACE', value: '3¢', cancel: true }),
    postage({ id: 'p_wreath', bg: '#f1e4c4', ink: '#9b2f36', artId: 'wreath', top: 'HAPPY HOLIDAYS', band: 'FROM OUR FAMILY', value: '8¢' }),
    postage({ id: 'p_candle', bg: '#eee0bd', ink: '#8a5a1c', artId: 'candle', top: 'PEACE ON EARTH', band: 'SILENT NIGHT', value: '2¢' }),
    { id: 'i_postmark', cat: 'vintage', w: 300, h: 176, svg: `
<defs>${INK(5)}</defs>
<g filter="url(#ink)" fill="none" stroke="#2f3a66">
  <circle cx="88" cy="88" r="78" stroke-width="5"/><circle cx="88" cy="88" r="56" stroke-width="2.5"/>
  ${[0, 1, 2, 3, 4].map(k => { const y = 40 + k * 24; let d = `M 172 ${y}`; for (let x = 172; x < 296; x += 16) d += ` Q ${x + 8} ${y + (Math.floor(x / 16) % 2 ? -9 : 9)} ${x + 16} ${y}`; return `<path d="${d}" stroke-width="4.5"/>`; }).join('')}
  <g stroke="none" fill="#2f3a66">
    ${arcText('pmT', 88, 88, 66, true, 'NORTH POLE', 15, '#2f3a66')}
    ${arcText('pmB', 88, 88, 72, false, "SANTA'S WORKSHOP", 12, '#2f3a66')}
    <text x="88" y="80" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="17">${MON}</text>
    <text x="88" y="104" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="26">${today.getDate()}</text>
    <text x="88" y="122" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="13">${today.getFullYear()}</text>
  </g>
</g>` },
    { id: 'i_approved', cat: 'vintage', w: 270, h: 140, svg: `
<defs>${INK(8)}</defs>
<g filter="url(#ink)" transform="rotate(-7 135 70)">
  <rect x="14" y="22" width="242" height="96" rx="12" fill="none" stroke="#c4232f" stroke-width="6"/>
  <rect x="24" y="32" width="222" height="76" rx="7" fill="none" stroke="#c4232f" stroke-width="2.5"/>
  <text x="135" y="78" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="38" letter-spacing="3" fill="#c4232f" stroke="#c4232f" textLength="196" lengthAdjust="spacingAndGlyphs">APPROVED</text>
  <text x="135" y="100" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="15" letter-spacing="3" fill="#c4232f" stroke="#c4232f">★ BY SANTA ★</text>
</g>` },
    { id: 'i_nice', cat: 'vintage', w: 210, h: 210, svg: `
<defs>${INK(13)}</defs>
<g filter="url(#ink)" transform="rotate(8 105 105)">
  <circle cx="105" cy="105" r="94" fill="none" stroke="#1f7a4a" stroke-width="6"/><circle cx="105" cy="105" r="62" fill="none" stroke="#1f7a4a" stroke-width="3"/>
  ${arcText('nT', 105, 105, 74, true, '★ OFFICIAL ★', 17, '#1f7a4a')}
  ${arcText('nB', 105, 105, 82, false, 'CERTIFIED', 17, '#1f7a4a')}
  <text x="105" y="100" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="30" fill="#1f7a4a">NICE</text>
  <text x="105" y="126" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="20" letter-spacing="2" fill="#1f7a4a">LIST ✓</text>
</g>` },
    { id: 'i_naughty', cat: 'vintage', w: 260, h: 120, svg: `
<defs>${INK(17)}</defs>
<g filter="url(#ink)" transform="rotate(-5 130 60)">
  <rect x="12" y="16" width="236" height="88" fill="none" stroke="#b3202c" stroke-width="7"/>
  <text x="130" y="62" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="34" letter-spacing="4" fill="#b3202c" stroke="#b3202c" textLength="200" lengthAdjust="spacingAndGlyphs">NAUGHTY</text>
  <text x="130" y="88" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="15" letter-spacing="4" fill="#b3202c" stroke="#b3202c">LIST · ${today.getFullYear()}</text>
</g>` },
    { id: 'i_dontopen', cat: 'vintage', w: 270, h: 130, svg: `
<defs>${INK(21)}</defs>
<g filter="url(#ink)" transform="rotate(4 135 65)">
  <rect x="12" y="14" width="246" height="102" fill="none" stroke="#7a3a1f" stroke-width="4" stroke-dasharray="14 6"/>
  <text x="135" y="58" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="27" letter-spacing="2" fill="#7a3a1f" stroke="#7a3a1f" textLength="214" lengthAdjust="spacingAndGlyphs">DO NOT OPEN</text>
  <text x="135" y="94" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="23" letter-spacing="2" fill="#7a3a1f" stroke="#7a3a1f" textLength="200" lengthAdjust="spacingAndGlyphs">UNTIL DEC 25</text>
</g>` },
    { id: 'i_love', cat: 'vintage', w: 250, h: 160, svg: `
<defs>${INK(27)}</defs>
<g filter="url(#ink)" transform="rotate(-6 125 80)">
  <ellipse cx="125" cy="80" rx="114" ry="68" fill="none" stroke="#8c2f5a" stroke-width="5"/>
  <ellipse cx="125" cy="80" rx="102" ry="56" fill="none" stroke="#8c2f5a" stroke-width="2"/>
  <text x="125" y="72" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="25" fill="#8c2f5a">Made with Love</text>
  <text x="125" y="104" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="15" letter-spacing="3" fill="#8c2f5a">♥ FAMILY ${today.getFullYear()} ♥</text>
</g>` },
    { id: 'i_airmail', cat: 'vintage', w: 280, h: 110, svg: `
<defs>${INK(31)}<pattern id="am" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="28" fill="#c4232f"/><rect x="14" width="9" height="28" fill="#27416a"/></pattern></defs>
<rect x="4" y="4" width="272" height="102" rx="4" fill="url(#am)"/>
<rect x="16" y="16" width="248" height="78" fill="#fbf3e1"/>
<g filter="url(#ink)">
  <text x="140" y="52" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="24" letter-spacing="3" fill="#27416a">PAR AVION</text>
  <text x="140" y="80" text-anchor="middle" font-family="${TYPE}" font-weight="900" stroke-width="1.2" font-size="16" letter-spacing="3" fill="#c4232f" stroke="#c4232f">VIA SANTA'S SLEIGH</text>
</g>` },
    { id: 'i_seal', cat: 'vintage', w: 180, h: 180, svg: `
<defs><radialGradient id="wax" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#e2505a"/><stop offset=".55" stop-color="#b3202c"/><stop offset="1" stop-color="#7d1119"/></radialGradient></defs>
<path d="M90 8 C112 10 122 4 138 18 C156 30 150 44 166 60 C178 78 168 92 172 110 C174 132 158 140 148 156 C132 174 116 166 98 174 C78 180 66 168 48 164 C26 156 26 140 14 124 C4 104 14 90 10 72 C8 50 24 42 34 28 C50 10 68 6 90 8 Z" fill="url(#wax)"/>
<circle cx="90" cy="90" r="54" fill="none" stroke="#7d1119" stroke-width="4" opacity=".7"/>
<circle cx="90" cy="90" r="54" fill="none" stroke="#f07a82" stroke-width="2" opacity=".5" transform="translate(-1.5 -1.5)"/>
<path d="${starPath(90, 90, 32, 13)}" fill="#8f1520" opacity=".85"/>
<path d="${starPath(88.5, 88.5, 32, 13)}" fill="none" stroke="#f58a92" stroke-width="2" opacity=".55"/>
<ellipse cx="62" cy="50" rx="16" ry="8" fill="#fff" opacity=".25" transform="rotate(-30 62 50)"/>` },
  ];
})();
STICKER_DEFS.push(...VINTAGE_STICKERS);

/* Word stamps. "\n" breaks a phrase onto two lines. */
const WORD_STAMPS = (() => {
  const R = '#e8394d', P = '#ff5fa2', G = '#1f9d55', Y = '#f0a818', B = '#3b5bdb', S = '#4fc3f7', V = '#9b5de5', O = '#ff9f43';
  const greet = [
  // greetings
  ['Merry Xmas!', R], ['メリクリ☆', P], ['HO HO HO', G], ['Merry\n& Bright', Y], ['Happy\nHolidays', B],
  ["Season's\nGreetings", R], ['Feliz Navidad', G], ['Joyeux Noël', V], ['Fa la la la la', P], ['Holly Jolly', G],
  ['Let it snow!', B], ['Snow much fun', S], ["'Tis the season", R], ['Joy ✦', Y], ['Peace & Love', V],
  ["Santa's\nfavourite", R], ["I'm on Santa's\nnice list ✓", G], ["I'm on Santa's\nnaughty list", R], ['Naughty\nor nice?', V],
  ['Dear Santa...', B], ['Cookies\nfor Santa', O], ['Elf Squad', G], ['Sleigh all day', R], ['Xmas szn ❄', S],
  ['Cozy szn', O], ['Oh what fun!', P], ['Best Xmas\nEver', B], ['Besties ♡', P],
  ['Under the\nmistletoe', G], ['Believe ✦', Y], ['Kawaii♡', P], ['さいこう!', V], ['2026', Y],
  ];
  const pop = [
  ['All I want\nfor Xmas is you', R], ["It's tiiime ❄", S], ['Last Christmas', B], ['Santa Baby', P],
  ['Jingle Bell Rock', R], ["Rockin' around\nthe tree", G], ['Santa Tell Me', V], ['Underneath\nthe Tree', G],
  ['Mistletoe ♡', P], ['Feliz Navidad ♪', O], ['Holly Jolly\nChristmas', G], ["Baby it's\ncold outside", B],
  ['Most wonderful\ntime of the year', Y], ['Walking in a\nwinter wonderland', S], ['Deck the halls', R], ['Silent night ✦', V],
  ['SANTA!\nI know him!', R], ['Grinch mode: OFF', G], ['In my\nfestive era', P],
  ['Merry Swiftmas', V], ['Very demure,\nvery festive', P], ['Merry Rizzmas', B], ['Main character\nenergy ✦', Y],
  ['Elf on the\nshelfie', R], ['Ho ho hold up', V], ['Slay bells\nringing', P],
  ];
  const family = [
    ['Family ♡', R], ['Brother\n& Sister', B], ['Sisters ♡', P], ['Brothers', G], ['Siblings ♡', V],
    ['Big Sis', P], ['Lil Sis', P], ['Big Bro', B], ['Lil Bro', B], ['Sibling Squad', Y],
    ['Mom & Dad ♡', R], ['Mum & Dad ♡', R], ['Grandma ♡', P], ['Grandpa ♡', B], ['Love you, Mom', R],
    ['Love you, Dad', B], ['Cousins Crew', G], ['The whole fam', Y], ['Christmas\nwith the fam', R], ['Home for\nChristmas', G],
    ['Together ♡', P], ['Family is\neverything', R], ['Best family\never', B], ['Family photo\n' + new Date().getFullYear(), Y], ['Matching PJs', G],
    ['Merry Christmas\nfrom our family', R], ['Made with love ♡', P], ['Forever family ♡', V], ['Our first\nChristmas', Y], ['Home sweet home', G],
  ];
  const tag = (list, cat) => list.map(([text, color]) => ({ text, color, cat }));
  return [...tag(greet, 'greet'), ...tag(family, 'family'), ...tag(pop, 'pop')];
})();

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
