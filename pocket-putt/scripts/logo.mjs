// Dessin de l'icône : l'emblème ailé, en or, sur le terrain partagé du duel (bleu contre rouge). Tout est vectoriel.
const N = '#0a1c4a', f1 = (n) => n.toFixed(1);
const lin = (id, s, d = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${d}>${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id, s, at = 'cx=".5" cy=".5" r=".5"') => `<radialGradient id="${id}" ${at}>${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const poly = (l, c, x = '') => `<path d="M${l.map((p) => p.map(f1).join(' ')).join('L')}z" fill="${c}"${x}/>`, flip = (l) => l.map(([x, y]) => [512 - x, y]);
const cut = [[332, 0], [180, 512]]; // la ligne de partage, légèrement inclinée
const rays = (c, o) => Array.from({ length: 20 }, (_, i) => { const a = (i * Math.PI) / 10 + 0.08, b = a + Math.PI / 20, q = (t) => `${f1(256 + 800 * Math.cos(t))} ${f1(262 + 800 * Math.sin(t))}`; return `<path d="M256 262L${q(a)}L${q(b)}z" fill="${c}" opacity="${o}"/>`; }).join('');
const star = (x, y, r, c = '#fff') => { const k = r * 0.13; return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}z" fill="${c}"/>`; };
/** Balle de golf en volume : alvéoles réparties sur une sphère puis projetées. */
function ball(x, y, r) {
  let d = ''; const n = 130, K = 0.42;
  for (let i = 0; i < n; i++) { const t = 1 - (2 * (i + 0.5)) / n, p = i * 2.39996, q = Math.sqrt(1 - t * t); let X = q * Math.cos(p), Y = t, Z = q * Math.sin(p); [Y, Z] = [Y * Math.cos(K) - Z * Math.sin(K), Y * Math.sin(K) + Z * Math.cos(K)]; if (Z < 0.2) continue;
    const a = (Math.atan2(Y, X) * 180) / Math.PI, R = r * 0.086, px = x + X * r * 0.96, py = y + Y * r * 0.96; d += `<g transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(a)})"><ellipse rx="${f1(R * Z)}" ry="${f1(R)}" fill="#6f86bd" opacity="${(0.25 + 0.3 * Z).toFixed(2)}"/></g><g transform="translate(${f1(px + R * 0.22)} ${f1(py + R * 0.32)}) rotate(${f1(a)})"><ellipse rx="${f1(R * Z * 0.72)}" ry="${f1(R * 0.72)}" fill="#fff" opacity=".75"/></g>`; }
  return `<circle cx="${x}" cy="${y}" r="${r + 9}" fill="${N}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#lB)"/>${d}<path d="M${x - r * 0.93} ${y + r * 0.2}A${r * 0.95} ${r * 0.95} 0 0 0 ${x + r * 0.9} ${y + r * 0.3}A${r * 1.15} ${r * 1.15} 0 0 1 ${x - r * 0.93} ${y + r * 0.2}z" fill="#4d63a3" opacity=".38"/><circle cx="${x}" cy="${y}" r="${r - 2.5}" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/><ellipse cx="${x - r * 0.36}" cy="${y - r * 0.5}" rx="${r * 0.3}" ry="${r * 0.17}" transform="rotate(-34 ${x - r * 0.36} ${y - r * 0.5})" fill="#fff"/>`;
}
const O = [[256, 100], [372, 148], [364, 300], [330, 356], [256, 424]], I = [[256, 140], [338, 174], [331, 288], [304, 332], [256, 378]]; // bouclier : bord et intérieur, moitié droite
/** Une plume dorée : face éclairée, face dans l'ombre, arête claire. */
const wing = [
  [[[366, 176], [492, 92], [470, 176], [376, 262]], 'g'], [[[370, 246], [476, 190], [450, 262], [372, 316]], 'c'], [[[366, 304], [446, 276], [418, 338], [338, 372]], 'c'],
];
const feather = (l, k, side) => { const [a, b, c, d] = l, m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], up = k === 'g' ? (side ? '#ffc93a' : '#fff0ae') : side ? '#ff6a58' : '#5cc0ff', lo = k === 'g' ? (side ? '#d17f0c' : '#f2a91e') : side ? '#c01c30' : '#1767dc', g = side ? (q) => q : flip; return poly(g([a, b, m]), up) + poly(g([m, b, c, d]), lo) + poly(g([[m[0], m[1] - 2], b, [m[0], m[1] + 2.5]]), '#fff', ' opacity=".7"'); };
const shape = () => { const all = [[...O, ...flip(O).reverse()], ...wing.flatMap(([l]) => [l, flip(l)]), [[256, 34], [292, 112], [256, 166], [220, 112]], [[256, 392], [282, 424], [256, 482], [230, 424]]]; return all.map((l) => `M${l.map((p) => p.map(f1).join(' ')).join('L')}z`).join(''); };
const ringR = ['#ffd75c', '#e39a1b', '#c87508', '#b96405'], ringL = ['#fff3bd', '#ffd45a', '#f0a826', '#dd8d12'];
/** k : taille du motif ; les icônes « maskable » d'Android sont rognées, le motif y est plus petit. */
export function icon(k = 1, crest = false) {
  const ring = [0, 1, 2, 3].map((i) => { const l = [O[i], O[i + 1], I[i + 1], I[i]]; return poly(flip(l), ringL[i]) + poly(l, ringR[i]); }).join(''), out = shape();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>
  ${rad('lL', [[0, '#5fd0ff'], [0.55, '#1e86f2'], [1, '#0a3fae']], 'gradientUnits="userSpaceOnUse" cx="190" cy="230" r="330"')}${rad('lR', [[0, '#ff8f6b'], [0.55, '#f03b3f'], [1, '#9c0f2e']], 'gradientUnits="userSpaceOnUse" cx="322" cy="250" r="330"')}
  ${rad('lG', [[0, '#fff6c9', 0.95], [0.45, '#ffd977', 0.42], [1, '#ffd977', 0]])}${rad('lB', [[0, '#fff'], [0.5, '#f3f6ff'], [0.82, '#b7c6e8'], [1, '#7c91c6']], 'cx=".36" cy=".28" r=".8"')}${rad('lH', [[0, '#3a2a86'], [0.6, '#1b1150'], [1, '#0c0730']], 'cx=".5" cy=".42" r=".62"')}
  ${lin('lV', [[0, '#000', 0], [1, '#050b2a', 0.5]])}${lin('lE', [[0, '#fff'], [0.5, '#fff6cf'], [1, '#ffcf4d']])}<clipPath id="lC"><path d="M${[...I, ...flip(I).reverse()].map((p) => p.join(' ')).join('L')}z"/></clipPath><clipPath id="lA"><path d="${out}"/></clipPath></defs>
  ${crest ? '' : `<path d="M0 0H${cut[0][0]}L${cut[1][0]} 512H0z" fill="url(#lL)"/><path d="M512 0H${cut[0][0]}L${cut[1][0]} 512H512z" fill="url(#lR)"/>${rays('#fff', 0.12)}
  <path d="M${cut[0][0] - 5} 0h10L${cut[1][0] + 5} 512h-10z" fill="url(#lE)"/><circle cx="256" cy="250" r="262" fill="url(#lG)"/><rect y="330" width="512" height="182" fill="url(#lV)"/>`}
  <g transform="translate(256 258) scale(${(k * 0.95).toFixed(3)}) translate(-256 -258)"><path d="${out}" fill="#050b2a" opacity=".4" transform="translate(0 15)" stroke="#050b2a" stroke-width="22" stroke-linejoin="round"/><path d="${out}" fill="${N}" stroke="${N}" stroke-width="22" stroke-linejoin="round"/>
  ${wing.map(([l, c]) => feather(l, c, 0) + feather(l, c, 1)).join('')}${ring}
  <path d="M${[...I, ...flip(I).reverse()].map((p) => p.join(' ')).join('L')}z" fill="url(#lH)" stroke="${N}" stroke-width="5" stroke-linejoin="round"/>
  <g clip-path="url(#lC)">${poly([[256, 140], [174, 174], [181, 288], [208, 332], [214, 200]], '#2f8df5', ' opacity=".85"')}${poly([[256, 140], [338, 174], [331, 288], [304, 332], [298, 200]], '#ee3d45', ' opacity=".85"')}${poly([[208, 332], [256, 378], [256, 336]], '#54b8ff')}${poly([[304, 332], [256, 378], [256, 336]], '#ff7466')}</g>
  ${poly([[256, 34], [220, 112], [256, 166]], '#fff3bd')}${poly([[256, 34], [292, 112], [256, 166]], '#e8a01c')}${poly([[256, 392], [230, 424], [256, 482]], '#ffe58c')}${poly([[256, 392], [282, 424], [256, 482]], '#d5850f')}
  ${ball(256, 252, 64)}
  <g clip-path="url(#lA)"><path d="M118 512L262 0h44L162 512z" fill="#fff" opacity=".1"/></g></g>
  ${crest ? '' : star(92, 82, 30) + star(432, 440, 24) + star(130, 440, 14, '#d8f1ff') + star(404, 62, 15, '#ffe3d6')}</svg>`;
}
/** Le blason seul, fond transparent, cadré au plus près : titre de l'accueil et de la connexion. */
export const crest = () => icon(1, true).replace('viewBox="0 0 512 512" width="512" height="512"', 'viewBox="20 28 472 460" width="472" height="460"');
