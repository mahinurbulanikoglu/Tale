const fs = require('fs');
const path = require('path');

const W = 1600, H = 1580;
const C = {
  bg: '#0f1424', line: '#e9dcc4', dim: '#8d93a8', wood: '#5a3b26', woodDark: '#3b2618',
  stone: '#4a4f63', stoneLight: '#6b6f80', back: '#2a3149', side: '#222940', ceil: '#191e31',
  floor: '#3d2a1d', amber: '#f2b45a', fire: '#ff8a3a', rug: '#7a2630', glass: '#1d3a66',
  have: '#7fc48a', mine: '#7fb0ff', missing: '#ffad5c',
};
const out = [];
const add = (s) => out.push(s);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, o = {}) => add(`<text x="${x}" y="${y}" font-size="${o.size || 15}" fill="${o.fill || C.line}" font-weight="${o.weight || 400}" text-anchor="${o.anchor || 'start'}"${o.italic ? ' font-style="italic"' : ''}>${esc(s)}</text>`);
const badge = (x, y, n, color = C.amber) => {
  add(`<circle cx="${x}" cy="${y}" r="13" fill="${C.bg}" stroke="${color}" stroke-width="2.5"/>`);
  text(x, y + 5, String(n), { size: 14, weight: 700, anchor: 'middle', fill: color });
};
const flame = (x, y, s = 1) => add(`<path d="M${x} ${y} q${-4 * s} ${-6 * s} 0 ${-13 * s} q${4 * s} ${7 * s} 0 ${13 * s}z" fill="${C.amber}"/><circle cx="${x}" cy="${y - 5 * s}" r="${12 * s}" fill="url(#glow)"/>`);

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, system-ui, sans-serif">`);
add(`<defs>
<filter id="sketch"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
<radialGradient id="glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
<radialGradient id="fireglow"><stop offset="0" stop-color="#ff9a40" stop-opacity=".6"/><stop offset="1" stop-color="#ff9a40" stop-opacity="0"/></radialGradient>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101c3c"/><stop offset="1" stop-color="#2f4f86"/></linearGradient>
<pattern id="bricks" width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="${C.back}"/><path d="M0 .5H64M0 16.5H64M.5 0V16M32.5 16V32" stroke="#3a4260" stroke-width="1.5"/></pattern>
<clipPath id="floorClip"><polygon points="300,600 1300,600 1600,900 0,900"/></clipPath>
</defs>`);
add(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);

// ---------- Kamera görünümü ----------
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">`);
add(`<polygon points="0,0 1600,0 1300,150 300,150" fill="${C.ceil}"/>`);
add(`<polygon points="0,0 300,150 300,600 0,900" fill="${C.side}"/>`);
add(`<polygon points="1600,0 1300,150 1300,600 1600,900" fill="${C.side}"/>`);
add(`<rect x="300" y="150" width="1000" height="450" fill="url(#bricks)"/>`);
add(`<polygon points="300,600 1300,600 1600,900 0,900" fill="${C.floor}"/>`);
add(`<g clip-path="url(#floorClip)" stroke="#5a4030" stroke-width="1.5">`);
for (let xb = 350; xb <= 1250; xb += 100) add(`<line x1="${xb}" y1="600" x2="${800 + (xb - 800) * 2.333}" y2="900"/>`);
for (const y of [630, 675, 740, 830]) add(`<line x1="0" y1="${y}" x2="1600" y2="${y}"/>`);
add(`</g>`);
// Kirişler
add(`<rect x="300" y="146" width="1000" height="14" fill="${C.woodDark}"/>`);
for (const xb of [420, 610, 800, 990, 1180]) add(`<line x1="${xb}" y1="150" x2="${xb + (xb - 800) * 0.667}" y2="0" stroke="${C.woodDark}" stroke-width="20"/>`);

// Kitaplıklar (raf yerleri)
const bookcase = (x0) => {
  add(`<rect x="${x0}" y="185" width="345" height="415" fill="${C.wood}"/>`);
  add(`<rect x="${x0 + 14}" y="200" width="317" height="388" fill="${C.woodDark}"/>`);
  const cols = [x0 + 14, x0 + 120, x0 + 226, x0 + 331];
  const rows = [200, 297, 394, 491, 588];
  for (let c = 1; c < 3; c++) add(`<rect x="${cols[c] - 4}" y="200" width="8" height="388" fill="${C.wood}"/>`);
  for (let r = 1; r < 4; r++) add(`<rect x="${x0 + 14}" y="${rows[r] - 5}" width="317" height="10" fill="${C.wood}"/>`);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const left = cols[c] + 8, right = cols[c + 1] - 8, bottom = rows[r + 1] - 6;
    for (let x = left; x + 9 <= right; x += 12) {
      const h = 58 + ((x * 7 + r * 13) % 22);
      add(`<rect x="${x}" y="${bottom - h}" width="9" height="${h}" fill="none" stroke="${C.dim}" stroke-width="1" stroke-dasharray="3 3"/>`);
    }
  }
};
bookcase(325);
bookcase(930);
// Şömine
add(`<rect x="690" y="150" width="220" height="450" fill="${C.stone}"/>`);
add(`<rect x="740" y="250" width="120" height="58" rx="6" fill="${C.wood}"/>`);
add(`<rect x="668" y="398" width="264" height="18" fill="${C.wood}"/>`);
add(`<rect x="700" y="416" width="200" height="184" fill="${C.stoneLight}"/>`);
add(`<path d="M735 600 V490 Q800 438 865 490 V600 Z" fill="#120c0a"/>`);
add(`<ellipse cx="800" cy="575" rx="120" ry="70" fill="url(#fireglow)" stroke="none"/>`);
add(`<path d="M770 595 q-6 -30 18 -60 q-4 26 12 34 q4 -24 20 -40 q6 34 -6 66 z" fill="${C.fire}"/>`);
add(`<rect x="676" y="370" width="8" height="28" fill="#efe6d6"/><rect x="916" y="370" width="8" height="28" fill="#efe6d6"/>`);
add(`</g>`);
flame(680, 370); flame(920, 370);
text(800, 276, '2026', { size: 13, anchor: 'middle', fill: '#f3dcb3', weight: 700 });
text(800, 298, '12 / 50', { size: 17, anchor: 'middle', fill: '#fffaf2', weight: 700 });

// Avize
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2"><line x1="800" y1="30" x2="800" y2="96"/><line x1="800" y1="96" x2="735" y2="118"/><line x1="800" y1="96" x2="865" y2="118"/><ellipse cx="800" cy="120" rx="80" ry="15" fill="none" stroke="${C.wood}" stroke-width="6"/></g>`);
for (const x of [730, 765, 800, 835, 870]) { add(`<rect x="${x - 3}" y="104" width="6" height="12" fill="#efe6d6"/>`); flame(x, 104, 0.8); }

// Pencere (sağ duvar)
const winPts = (u0, u1, v0, v1) => {
  const at = (x, v) => { const ce = 150 - (x - 1300) * 0.5, fl = 600 + (x - 1300); return ce + (fl - ce) * v; };
  return { x0: u0, x1: u1, a: at(u0, v0), b: at(u0, v1), c: at(u1, v1), d: at(u1, v0) };
};
const w = winPts(1360, 1515, 0.3, 0.72);
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2">`);
add(`<path d="M${w.x0} ${w.b} L${w.x0} ${w.a} Q${(w.x0 + w.x1) / 2} ${Math.min(w.a, w.d) - 95} ${w.x1} ${w.d} L${w.x1} ${w.c} Z" fill="url(#night)" stroke="${C.wood}" stroke-width="9"/>`);
add(`<line x1="${(w.x0 + w.x1) / 2}" y1="${(w.a + w.d) / 2 - 60}" x2="${(w.x0 + w.x1) / 2}" y2="${(w.b + w.c) / 2}" stroke="${C.wood}" stroke-width="5"/>`);
add(`<path d="M1385 470 L1420 430 L1445 450 L1470 415 L1500 455 L1500 500 L1385 520 Z" fill="#0c1428" stroke="none"/>`);
add(`</g>`);
for (const [x, y] of [[1390, 300], [1420, 340], [1470, 285], [1490, 360], [1440, 390]]) add(`<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`);
add(`<circle cx="1460" cy="330" r="12" fill="#f3e3b0"/>`);

// Fenerler
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2"><rect x="105" y="370" width="22" height="34" fill="#3a2a18"/><rect x="1325" y="310" width="20" height="30" fill="#3a2a18"/></g>`);
flame(116, 392); flame(1335, 330);

// Gramofon + kahve dolabı (sol duvar)
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2">`);
add(`<polygon points="150,600 330,600 350,585 170,585" fill="${C.wood}"/>`);
add(`<rect x="150" y="600" width="180" height="100" fill="${C.woodDark}"/>`);
add(`<line x1="240" y1="600" x2="240" y2="700"/>`);
add(`<rect x="170" y="566" width="62" height="22" fill="${C.wood}"/><ellipse cx="201" cy="566" rx="26" ry="6" fill="#151515"/>`);
add(`<path d="M214 566 L222 520 Q228 480 262 470 L274 500 Q244 506 232 530 L226 566 Z" fill="#b8893a"/>`);
add(`<path d="M282 588 L284 560 Q298 548 312 560 L314 588 Z" fill="#b5652e"/><path d="M312 566 q12 2 10 14" fill="none"/>`);
add(`<rect x="292" y="574" width="14" height="14" fill="#efe6d6"/>`);
add(`</g>`);
add(`<path d="M298 548 q-6 -10 2 -20 M306 546 q-6 -10 2 -20" stroke="#cfd6e0" stroke-width="1.5" fill="none" opacity=".7"/>`);

// Satranç köşesi
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2">`);
add(`<rect x="198" y="700" width="70" height="12" fill="${C.wood}"/><rect x="198" y="640" width="12" height="125" fill="${C.wood}"/><rect x="256" y="712" width="10" height="55" fill="${C.wood}"/>`);
add(`<path d="M246 640 Q230 652 236 712 L282 712 Q290 668 270 642 Z" fill="#6b4a7a"/>`);
add(`<circle cx="256" cy="622" r="19" fill="#e8c9a8"/><path d="M237 620 Q238 596 258 598 Q278 600 276 624 Q282 650 270 660 L270 630 Q256 612 242 630 L242 660 Q232 645 237 620 Z" fill="#3a2418"/>`);
add(`<path d="M272 668 Q300 676 322 690" fill="none" stroke="#6b4a7a" stroke-width="9"/>`);
add(`<path d="M246 712 L246 760 M266 712 L272 760" stroke="#2a2a3a" stroke-width="9"/>`);
add(`<ellipse cx="370" cy="712" rx="92" ry="22" fill="${C.wood}"/><rect x="362" y="712" width="16" height="60" fill="${C.woodDark}"/><ellipse cx="370" cy="774" rx="36" ry="7" fill="${C.woodDark}"/>`);
add(`<polygon points="322,702 410,702 422,716 334,716" fill="#d9c7a3"/>`);
for (let i = 0; i < 6; i++) add(`<rect x="${330 + i * 14}" y="703" width="7" height="6" fill="#2a1d14" stroke="none"/>`);
for (const [x, c] of [[340, '#f5ecd9'], [352, '#f5ecd9'], [388, '#1d1410'], [402, '#1d1410']]) add(`<rect x="${x}" y="690" width="6" height="12" rx="2" fill="${c}"/>`);
add(`<rect x="466" y="690" width="12" height="90" fill="${C.wood}"/><rect x="430" y="725" width="60" height="12" fill="${C.wood}"/><rect x="432" y="737" width="8" height="45" fill="${C.wood}"/><rect x="482" y="737" width="8" height="45" fill="${C.wood}"/>`);
add(`<rect x="408" y="680" width="6" height="20" fill="#efe6d6"/>`);
add(`</g>`);
flame(411, 680);

// Orta halı + karakter alanı
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2">`);
add(`<polygon points="610,640 990,640 1070,770 530,770" fill="${C.rug}"/><polygon points="632,652 968,652 1035,760 565,760" fill="none" stroke="#d6a24a" stroke-width="2"/>`);
add(`<ellipse cx="900" cy="690" rx="34" ry="9" fill="none" stroke="${C.mine}" stroke-dasharray="6 5"/>`);
add(`<path d="M886 690 L886 640 Q900 606 914 640 L914 690" fill="none" stroke="${C.mine}" stroke-dasharray="6 5"/><circle cx="900" cy="602" r="13" fill="none" stroke="${C.mine}" stroke-dasharray="6 5"/>`);
add(`</g>`);

// Okuma köşesi (sağ)
add(`<g filter="url(#sketch)" stroke="${C.line}" stroke-width="2">`);
add(`<ellipse cx="1300" cy="815" rx="190" ry="44" fill="${C.rug}"/><ellipse cx="1300" cy="815" rx="165" ry="34" fill="none" stroke="#d6a24a"/>`);
add(`<path d="M1236 640 Q1236 600 1300 600 Q1364 600 1364 640 L1364 730 L1236 730 Z" fill="#6a3a1f"/>`);
add(`<rect x="1216" y="690" width="40" height="70" rx="12" fill="#7a4526"/><rect x="1344" y="690" width="40" height="70" rx="12" fill="#7a4526"/>`);
add(`<rect x="1250" y="715" width="100" height="40" rx="8" fill="#8a5230"/><rect x="1226" y="758" width="10" height="22" fill="${C.woodDark}"/><rect x="1364" y="758" width="10" height="22" fill="${C.woodDark}"/>`);
add(`<rect x="1418" y="700" width="70" height="10" fill="${C.wood}"/><rect x="1428" y="710" width="8" height="70" fill="${C.wood}"/><rect x="1470" y="710" width="8" height="70" fill="${C.wood}"/>`);
add(`<rect x="1446" y="674" width="8" height="26" fill="#efe6d6"/>`);
add(`<path d="M1168 828 Q1166 800 1200 798 Q1236 800 1232 826 Z" fill="#9a9a90"/><path d="M1224 806 l4 -14 l6 12 M1212 802 l2 -14 l8 10" fill="#9a9a90"/><path d="M1168 826 q-20 2 -14 -14" fill="none" stroke="#9a9a90" stroke-width="5"/>`);
add(`</g>`);
flame(1450, 674);

// Numaralar
[[500, 225, 1], [800, 470, 2], [800, 236, 3], [920, 112, 4], [1440, 255, 5], [1300, 590, 6], [1453, 650, 7], [1200, 775, 8], [210, 455, 9], [298, 525, 10], [370, 650, 11], [945, 600, 12]].forEach(([x, y, n]) => badge(x, y, n));
add(`<rect x="12" y="10" width="640" height="58" rx="10" fill="${C.bg}" opacity=".85"/>`);
text(24, 34, 'My Library · taslak sahne (sabit kamera görünümü)', { size: 22, weight: 700 });
text(24, 58, 'Kesikli çizgili dikdörtgenler: kullanıcının yerleştireceği kitap yerleri (slot_000, slot_001…)', { size: 14, fill: C.dim });

// ---------- Kuşbakışı plan ----------
const PX = 120, PY = 990, S = 80;
text(PX, PY - 22, 'Kuşbakışı plan', { size: 20, weight: 700 });
add(`<g stroke="${C.line}" stroke-width="2" fill="none">`);
add(`<path d="M${PX} ${PY + 480} V${PY} H${PX + 640} V${PY + 480}"/>`);
add(`<line x1="${PX}" y1="${PY + 480}" x2="${PX + 640}" y2="${PY + 480}" stroke-dasharray="8 6" stroke="${C.dim}"/>`);
add(`<rect x="${PX + 20}" y="${PY}" width="250" height="32" fill="${C.wood}"/><rect x="${PX + 370}" y="${PY}" width="250" height="32" fill="${C.wood}"/>`);
add(`<rect x="${PX + 275}" y="${PY}" width="90" height="42" fill="${C.stone}"/><rect x="${PX + 290}" y="${PY + 42}" width="60" height="18" fill="${C.stoneLight}"/>`);
add(`<rect x="${PX}" y="${PY + 70}" width="34" height="140" fill="${C.woodDark}"/>`);
add(`<circle cx="${PX + 135}" cy="${PY + 370}" r="40" fill="${C.wood}"/><rect x="${PX + 60}" y="${PY + 352}" width="34" height="34" fill="#6b4a7a"/><rect x="${PX + 176}" y="${PY + 352}" width="34" height="34" fill="${C.woodDark}"/>`);
add(`<line x1="${PX + 640}" y1="${PY + 110}" x2="${PX + 640}" y2="${PY + 290}" stroke="#7fb0ff" stroke-width="7"/>`);
add(`<rect x="${PX + 520}" y="${PY + 170}" width="64" height="64" rx="10" fill="#6a3a1f"/><rect x="${PX + 596}" y="${PY + 250}" width="34" height="34" fill="${C.wood}"/>`);
add(`<ellipse cx="${PX + 540}" cy="${PY + 300}" rx="88" ry="44" fill="${C.rug}" opacity=".8"/><ellipse cx="${PX + 500}" cy="${PY + 310}" rx="18" ry="11" fill="#9a9a90"/>`);
add(`<rect x="${PX + 200}" y="${PY + 130}" width="240" height="170" fill="${C.rug}" opacity=".75"/>`);
add(`<circle cx="${PX + 320}" cy="${PY + 215}" r="34" stroke="${C.amber}" stroke-dasharray="5 5"/>`);
add(`<circle cx="${PX + 400}" cy="${PY + 120}" r="18" stroke="${C.mine}" stroke-dasharray="5 5"/>`);
add(`<path d="M${PX + 320} ${PY + 560} L${PX - 40} ${PY + 470} M${PX + 320} ${PY + 560} L${PX + 680} ${PY + 470}" stroke="${C.dim}" stroke-dasharray="4 6"/>`);
add(`<rect x="${PX + 302}" y="${PY + 548}" width="36" height="24" rx="4" fill="${C.bg}"/><circle cx="${PX + 320}" cy="${PY + 560}" r="7"/>`);
add(`</g>`);
text(PX + 320, PY - 6, '≈ 8 m', { size: 13, fill: C.dim, anchor: 'middle' });
text(PX + 660, PY + 400, '≈ 6 m', { size: 13, fill: C.dim });
text(PX + 350, PY + 566, 'Kamera: sabit, göz hizasının biraz üstü', { size: 13, fill: C.dim });
[[PX + 145, PY + 16, 1], [PX + 320, PY + 22, 2], [PX + 320, PY + 215, 4], [PX + 640, PY + 80, 5], [PX + 552, PY + 200, 6], [PX + 613, PY + 267, 7], [PX + 470, PY + 330, 8], [PX + 17, PY + 110, 9], [PX + 17, PY + 175, 10], [PX + 135, PY + 370, 11], [PX + 400, PY + 120, 12]]
  .forEach(([x, y, n]) => badge(x, y, n));

// ---------- Parça listesi ----------
const LX = 880;
text(LX, PY - 22, 'Parçalar ve kaynakları', { size: 20, weight: 700 });
const legend = [
  [1, 'Kitaplıklar + raf yerleri', 'Blender (ben): yer işaretleriyle', C.mine],
  [2, 'Şömine (ateş türleri değişir)', 'Blender (ben)', C.mine],
  [3, 'Okuma hedefi plaketi (12 / 50)', 'Blender (ben)', C.mine],
  [4, 'Avize, mumlar, duvar fenerleri', 'Quaternius MegaKit: var', C.have],
  [5, 'Kemerli pencere + manzara katmanı', 'Blender (ben) + manzara görselleri', C.mine],
  [6, 'Okuma koltuğu', 'Eksik: ortaçağ tarzı koltuk', C.missing],
  [7, 'Yan sehpa + mum', 'MegaKit Nightstand, Candle: var', C.have],
  [8, 'Kedi + yuvarlak halı', 'Kedi eksik, halı Blender (ben)', C.missing],
  [9, 'Gramofon (plak sürükle-bırak)', 'Eksik', C.missing],
  [10, 'Kahve köşesi (bakır cezve, fincan)', 'MegaKit Cabinet, Pot, Mug: var', C.have],
  [11, 'Satranç masası + satranççı kadın', 'Masa/sandalye: MegaKit · takım: ben · kadın eksik', C.missing],
  [12, 'Karakterim (ileride)', 'Sonraki aşama', C.dim],
  ['', 'Duvar, zemin, kirişler, halı', 'Blender (ben) + ambientCG dokuları', C.mine],
];
legend.forEach(([n, name, src, color], i) => {
  const y = PY + 14 + i * 40;
  if (n !== '') badge(LX + 14, y, n, color); else add(`<circle cx="${LX + 14}" cy="${y}" r="6" fill="${color}"/>`);
  text(LX + 40, y - 2, name, { size: 15, weight: 600 });
  text(LX + 40, y + 16, src, { size: 13, fill: color });
});
const ky = PY + 14 + legend.length * 40 + 8;
[[C.have, 'pakette var'], [C.mine, 'Blender\'da ben yapacağım'], [C.missing, 'eksik: bulunacak']].forEach(([c, t], i) => {
  add(`<circle cx="${LX + 14 + i * 230}" cy="${ky}" r="7" fill="${c}"/>`);
  text(LX + 28 + i * 230, ky + 5, t, { size: 13, fill: C.dim });
});

add('</svg>');
fs.writeFileSync(path.join(__dirname, 'room-sketch.svg'), out.join('\n'));
console.log('ok');
