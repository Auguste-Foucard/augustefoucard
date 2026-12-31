/**
 * Prestige : le cadre qui entoure un portrait. Permanent, purement visuel, jamais redescendu.
 * 1 émeraude · 2 améthyste · 3 rubis · 4 obsidienne · 5 obsidienne et or · 6 couronne d'énergie
 * 7 saphir et platine · 8 phénix · 9 dragon de jade · 10 galaxie · 11 soleil royal · 12 diamant prismatique · 13 couronne suprême, comme les emblèmes. Chaque rang ajoute une couche : pointes, ailes, anneau, étincelles.
 */
interface Look { a: string; b: string; c: string; gem: [string, string, string] }
const L: Look[] = [
  { a: '#8dffd9', b: '#14b085', c: '#04604a', gem: ['#d5fff0', '#2fe0ab', '#0a7d62'] }, { a: '#e6b8ff', b: '#9440e0', c: '#48148a', gem: ['#fbeaff', '#b867f5', '#6419ab'] }, { a: '#ffb0a3', b: '#dd2540', c: '#75061f', gem: ['#ffe9b0', '#ff5a5a', '#a30b2a'] },
  { a: '#8a80bd', b: '#3a3260', c: '#120e24', gem: ['#ecd0ff', '#a24dff', '#5a1aa6'] }, { a: '#fff0b8', b: '#d79a30', c: '#8a5207', gem: ['#d9a6ff', '#7c2bf0', '#2a0a5a'] }, { a: '#fff6d2', b: '#e9ab32', c: '#9a5c08', gem: ['#ffffff', '#d08bff', '#7c2bf0'] },
  { a: '#f4fbff', b: '#8fb4e0', c: '#1f4f9a', gem: ['#d6f0ff', '#2f8bff', '#0c3fa8'] }, { a: '#fff0a0', b: '#ff9a24', c: '#b3280f', gem: ['#fff0b0', '#ff4a1f', '#8c160c'] }, { a: '#fff0b4', b: '#d0952a', c: '#6e4608', gem: ['#c8ffd8', '#1ed080', '#07603a'] },
  { a: '#ffc4f4', b: '#8a4cf0', c: '#2a2fb0', gem: ['#ffffff', '#5fe0ff', '#2a62d8'] }, { a: '#fffbe0', b: '#ffb92e', c: '#b8650c', gem: ['#ffd0c4', '#ff4a3a', '#a30b1a'] }, { a: '#ffffff', b: '#b4e4ff', c: '#8f7fd8', gem: ['#ffffff', '#ff9ae4', '#8a6cf0'] },
  { a: '#f0c8ff', b: '#8a2bf0', c: '#2a0a5a', gem: ['#e8fbff', '#4fc4ff', '#1a62d0'] },
];
const P = (r: number, d: number) => { const a = (d * Math.PI) / 180; return [100 + Math.sin(a) * r, 100 - Math.cos(a) * r].map((v) => v.toFixed(1)).join(' '); };
const kite = (d: number, r0: number, r1: number, w: number, a: string, b: string) => `<path d="M${P(r0, d)}L${P((r0 + r1) / 2, d - w)}L${P(r1, d)}z" fill="${a}"/><path d="M${P(r0, d)}L${P((r0 + r1) / 2, d + w)}L${P(r1, d)}z" fill="${b}"/>`;
const gem = (d: number, r: number, z: number, g: Look['gem']) => { const [x, y] = P(r, d).split(' ').map(Number); return `<g transform="translate(${x} ${y})"><path d="M0-${z * 1.35}L${z} 0L0 ${z * 1.35}L-${z} 0z" fill="${g[1]}" stroke="#1a0d2e" stroke-width="2.500"/><path d="M0-${z * 1.35}L-${z} 0H0z" fill="${g[0]}"/><path d="M0 ${z * 1.35}L${z} 0H0z" fill="${g[2]}"/></g>`; };
const both = (d: number, r0: number, r1: number, w: number, a: string, b: string) => kite(d, r0, r1, w, a, b) + kite(-d, r0, r1, w, b, a);
/** Rayons autour du cadre ; ils tournent lentement. */
const rays = (n: number, r1: number, a: string, b: string) => `<g class="p-ro">${Array.from({ length: n }, (_, i) => kite((i * 360) / n, 62, i % 2 ? r1 - 9 : r1, 120 / n, a, b)).join('')}</g>`;
/** Couronne posée en haut du cadre, une pierre au centre. */
const crown = (l: Look) => { const h = 'M68 32L63 9L78 19L87 1L96 17L100-5', d = `${h}L104 17L113 1L122 19L137 9L132 32z`; return `<path d="${d}" fill="${l.b}" stroke="#120a24" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="${l.b}"/><path d="${h}V32z" fill="${l.a}"/><path d="M67 30H133L131 38H69z" fill="${l.c}"/>${[[63, 8], [87, 0], [113, 0], [137, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${l.gem[0]}"/>`).join('')}<circle cx="100" cy="-5" r="4.600" fill="#fff"/>${gem(0, 78, 6.5, l.gem)}`; };
const OR = { a: '#fffbe0', b: '#ffc23a', c: '#9c5f0a' };
/** Parures des sept derniers cadres : ce qui passe derrière le portrait, puis devant. */
const GRAND: ((l: Look) => [string, string])[] = [
  // Saphir et platine : éclats de glace
  (l) => [both(58, 64, 104, 7, l.a, l.b) + both(76, 64, 97, 7, '#d5e9ff', '#6f9fdc') + both(94, 64, 102, 7, l.a, l.b) + both(112, 64, 95, 7, '#a9d0ff', '#3f74c4') + both(130, 64, 90, 7, '#d5e9ff', '#3f74c4'), both(34, 66, 92, 7, '#d9efff', '#5b9ce6') + both(17, 66, 97, 8, '#ffffff', '#8fb4e0') + kite(0, 62, 106, 10, '#ffffff', '#5aa6f5') + gem(0, 76, 12, l.gem) + kite(180, 64, 94, 10, '#f4fbff', '#5b9ce6')],
  // Phénix : plumes de feu
  (l) => [both(48, 64, 105, 8, '#fff3a8', '#ffb52e') + both(64, 64, 106, 8, '#ffd65a', '#ff8a1f') + both(80, 64, 104, 8, '#ffab3d', '#f2521b') + both(96, 64, 100, 8, '#ff8f3a', '#e0431a') + both(112, 64, 95, 8, '#ff7a35', '#c3201f') + `<g>${both(164, 64, 102, 8, '#ffb23a', '#f2521b')}${kite(180, 64, 108, 9, '#fff0a0', '#ff8f22')}</g>`, both(30, 66, 93, 7, '#ffcf4a', '#f26a1b') + both(15, 66, 99, 8, '#ffe58a', '#ff9a24') + kite(0, 62, 107, 10, '#fff7c4', '#ff9a24') + gem(0, 76, 12, l.gem) + gem(180, 72, 7, l.gem)],
  // Dragon de jade : cornes d'or, écailles et griffes
  (l) => [both(62, 64, 97, 9, '#a8ffc4', '#1ea866') + both(80, 64, 102, 9, '#6df0a0', '#0f8450') + both(98, 64, 97, 9, '#a8ffc4', '#1ea866') + both(116, 64, 101, 9, '#6df0a0', '#0f8450') + both(134, 64, 92, 9, '#3fd884', '#07603a'), both(36, 62, 110, 9, '#fff3b8', '#d99a26') + both(18, 66, 91, 8, '#a8ffc4', '#0f8450') + Array.from({ length: 11 }, (_, i) => gem(95 + i * 17, 70, 4, ['#a8ffc4', '#1ea866', '#07603a'])).join('') + kite(0, 62, 103, 11, l.a, l.b) + gem(0, 76, 12, l.gem) + both(165, 66, 94, 7, l.a, l.b) + kite(180, 64, 99, 8, l.a, l.b)],
  // Galaxie : planètes en orbite
  (l) => [both(58, 64, 101, 9, '#ffb8f2', '#b13fe0') + both(84, 64, 98, 9, '#a9b8ff', '#5a3fe6') + both(110, 64, 98, 9, '#7be0ff', '#2a62d8') + `<g class="p-ro"><ellipse cx="100" cy="100" rx="98" ry="80" fill="none" stroke="#ff7be0" stroke-width="3.500" opacity=".8" transform="rotate(-24 100 100)"/><ellipse cx="100" cy="100" rx="98" ry="80" fill="none" stroke="#7be8ff" stroke-width="2.600" opacity=".9" transform="rotate(40 100 100)"/></g>`, `<g class="p-ro"><circle cx="189" cy="60" r="8" fill="#ffd0f4"/><circle cx="191" cy="62" r="5.500" fill="#e24fc0"/><circle cx="24" cy="37" r="7" fill="#d4faff"/><circle cx="26" cy="39" r="4.800" fill="#28b4e8"/><circle cx="48" cy="180" r="5.500" fill="#ffe28a"/></g>` + both(17, 66, 94, 8, '#ffd8f8', '#8a4cf0') + kite(0, 62, 105, 11, '#ffffff', '#b15cff') + gem(0, 76, 12, l.gem) + Array.from({ length: 9 }, (_, i) => { const [x, y] = P(70, 60 + i * 30).split(' '); return `<circle cx="${x}" cy="${y}" r="${1.8 + (i % 3) * 0.7}" fill="#fff"/>`; }).join('')],
  // Soleil royal : rayons et couronne
  (l) => [rays(24, 106, '#fff3b0', '#ffb01f'), gem(90, 71, 6, l.gem) + gem(270, 71, 6, l.gem) + both(150, 66, 88, 7, l.a, l.b) + kite(180, 64, 95, 9, l.a, l.b) + gem(180, 74, 8, l.gem) + crown(l)],
  // Diamant prismatique : cristaux clairs et anneau arc-en-ciel
  (l) => [both(46, 64, 105, 8, '#ffffff', '#b8f2ff') + both(64, 64, 100, 8, '#fff0fb', '#ffb4ea') + both(82, 64, 105, 8, '#f4ffef', '#a9f5c4') + both(100, 64, 100, 8, '#fffbe6', '#ffd98a') + both(118, 64, 103, 8, '#f6f0ff', '#c4a8ff') + both(136, 64, 95, 8, '#ffffff', '#a8e4ff') + '<g class="p-ro"><circle cx="100" cy="100" r="85" fill="none" stroke="url(#eR)" stroke-width="6"/><circle cx="100" cy="100" r="90" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 22 50 28 90 36"/></g>', both(30, 66, 95, 7, '#ffe4fa', '#ffa8e6') + both(15, 66, 100, 8, '#ffffff', '#a8e4ff') + kite(0, 62, 108, 11, '#ffffff', '#c8d8ff') + gem(0, 76, 13, l.gem) + kite(180, 64, 102, 10, '#ffffff', '#a8d8ff') + gem(180, 73, 8, l.gem)],
  // Couronne suprême : rayons, ailes d'or blanc, halo arc-en-ciel et grande couronne
  (l) => [rays(28, 102, '#fff6cc', '#ffbe3a') + '<g class="p-ro r2"><circle cx="100" cy="100" r="84" fill="none" stroke="url(#eR)" stroke-width="7"/></g>' + both(56, 64, 105, 8, '#ffffff', '#ffe08a') + both(73, 64, 103, 8, '#ffffff', '#ffd05a') + both(90, 64, 101, 8, '#fffbe8', '#f7b936') + both(107, 64, 99, 8, '#fff2c0', '#e09a20') + both(124, 64, 97, 8, '#ffe89a', '#b8720f'), [62, 90, 118, 242, 270, 298].map((d) => gem(d, 70, 5, ['#ffffff', '#ff8ae8', '#8a3cf0'])).join('') + both(162, 66, 96, 8, OR.a, OR.b) + kite(180, 64, 103, 10, OR.a, OR.b) + gem(180, 75, 10, ['#ffffff', '#ff8ae8', '#8a3cf0']) + crown({ ...OR, gem: l.gem })],
];
/** Cadre complet, posé autour d'un portrait de rayon 64 dans une vue de 200. */
export function frame(n: number): string {
  if (!n) return ''; const l = L[n - 1], u = `pg${n}`, hot = n > 6 ? ['#5ab4ff', '#ff7a1f', '#2fe08a', '#d060ff', '#ffd23e', '#d4f4ff', '#ffe07a'][n - 7] : n >= 4 ? '#a24dff' : l.a, top = GRAND[n - 7]?.(l); let back = '', front = '';
  back += `<circle class="p-gl" cx="100" cy="100" r="${84 + Math.min(n, 10) * 2}" fill="url(#${u}g)"/>`;
  if (top) back += top[0];
  if (n >= 3 && !top) for (const s of [-1, 1]) back += kite(s * 118, 66, 90 + n, s * 7, l.a, l.b) + kite(s * 100, 66, 94 + n, s * 7, l.a, l.c) + (n >= 5 ? kite(s * 82, 66, 99, s * 6, l.a, l.b) : '');
  if (n === 6) back += `<g class="p-ro"><circle cx="100" cy="100" r="88" fill="none" stroke="#7c2bf0" stroke-width="5" opacity=".5"/><circle cx="100" cy="100" r="88" fill="none" stroke="#e6c4ff" stroke-width="2" stroke-dasharray="110 22 54 12 142 28 94 16"/></g>`;
  front += `<circle cx="100" cy="100" r="70" fill="none" stroke="#120a24" stroke-width="15"/><circle cx="100" cy="100" r="70" fill="none" stroke="url(#${u}r)" stroke-width="11"/><circle cx="100" cy="100" r="65.500" fill="none" stroke="${l.c}" stroke-width="2"/>`;
  if (n >= 2 && !top) for (const d of n >= 4 ? [45, 135, 225, 315] : [90, 270]) front += gem(d, 70, 6, l.gem);
  if (n >= 4) front += `<circle class="p-ro r2" cx="100" cy="100" r="70" fill="none" stroke="${top ? '#fff' : hot}" stroke-width="2.500" stroke-linecap="round" stroke-dasharray="46 101 30 263"/>`;
  if (top) front += top[1]; else {
  front += n >= 3 ? kite(-15, 66, 90, 9, l.a, l.b) + kite(15, 66, 90, 9, l.b, l.c) + kite(0, 64, 101, 11, l.a, l.b) : kite(0, 64, 90, 12, l.a, l.b); front += gem(0, 76, 9 + n * 0.6, l.gem) + (n >= 5 ? kite(180, 64, 90, 10, l.a, l.b) + gem(180, 74, 7, l.gem) : ''); }
  for (let i = 0; i < n * 2 - 1; i++) { const [x, y] = P(80 + ((i * 37) % 15), (i * 137.5 + 24) % 360).split(' ').map(Number), z = 3 + (i % 3) * 1.3; front += `<path class="p-sp" style="animation-delay:-${(i * 0.47).toFixed(2)}s" d="M${x} ${y - z}L${x + z * 0.4} ${y}L${x} ${y + z}L${x - z * 0.4} ${y}z" fill="${i % 2 ? '#fff' : l.gem[0]}"/>`; }
  const defs = `<defs><radialGradient id="${u}g"><stop offset=".55" stop-color="${hot}" stop-opacity=".85"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${l.a}"/><stop offset=".5" stop-color="${l.b}"/><stop offset=".75" stop-color="${l.a}"/><stop offset="1" stop-color="${l.c}"/></linearGradient></defs>`;
  return `<svg class="pfr b" viewBox="0 0 200 200" aria-hidden="true">${defs}${back}</svg><svg class="pfr" viewBox="0 0 200 200" aria-hidden="true">${front}</svg>`;
}
/** Portrait encadré, pour les cartes de joueur. Sans prestige, le portrait reste tel quel. */
export const framed = (n: number | undefined, html: string) => (n ? `<span class="pfw">${html}${frame(n)}</span>` : html);
