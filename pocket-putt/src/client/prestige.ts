/**
 * Prestige : le cadre qui entoure un portrait. Permanent, purement visuel, jamais redescendu.
 * 1 émeraude · 2 améthyste · 3 rubis · 4 obsidienne · 5 obsidienne et or · 6 couronne d'énergie. Chaque rang ajoute une couche : pointes, ailes, anneau, étincelles.
 */
interface Look { a: string; b: string; c: string; gem: [string, string, string] }
const L: Look[] = [
  { a: '#8dffd9', b: '#14b085', c: '#04604a', gem: ['#d5fff0', '#2fe0ab', '#0a7d62'] }, { a: '#e6b8ff', b: '#9440e0', c: '#48148a', gem: ['#fbeaff', '#b867f5', '#6419ab'] }, { a: '#ffb0a3', b: '#dd2540', c: '#75061f', gem: ['#ffe9b0', '#ff5a5a', '#a30b2a'] },
  { a: '#8a80bd', b: '#3a3260', c: '#120e24', gem: ['#ecd0ff', '#a24dff', '#5a1aa6'] }, { a: '#fff0b8', b: '#d79a30', c: '#8a5207', gem: ['#d9a6ff', '#7c2bf0', '#2a0a5a'] }, { a: '#fff6d2', b: '#e9ab32', c: '#9a5c08', gem: ['#ffffff', '#d08bff', '#7c2bf0'] },
];
const P = (r: number, d: number) => { const a = (d * Math.PI) / 180; return [100 + Math.sin(a) * r, 100 - Math.cos(a) * r].map((v) => v.toFixed(1)).join(' '); };
const kite = (d: number, r0: number, r1: number, w: number, a: string, b: string) => `<path d="M${P(r0, d)}L${P((r0 + r1) / 2, d - w)}L${P(r1, d)}z" fill="${a}"/><path d="M${P(r0, d)}L${P((r0 + r1) / 2, d + w)}L${P(r1, d)}z" fill="${b}"/>`;
const gem = (d: number, r: number, z: number, g: Look['gem']) => { const [x, y] = P(r, d).split(' ').map(Number); return `<g transform="translate(${x} ${y})"><path d="M0-${z * 1.35}L${z} 0L0 ${z * 1.35}L-${z} 0z" fill="${g[1]}" stroke="#1a0d2e" stroke-width="2.500"/><path d="M0-${z * 1.35}L-${z} 0H0z" fill="${g[0]}"/><path d="M0 ${z * 1.35}L${z} 0H0z" fill="${g[2]}"/></g>`; };
/** Cadre complet, posé autour d'un portrait de rayon 64 dans une vue de 200. */
export function frame(n: number): string {
  if (!n) return ''; const l = L[n - 1], u = `pg${n}`, hot = n >= 4 ? '#a24dff' : l.a; let back = '', front = '';
  back += `<circle class="p-gl" cx="100" cy="100" r="${84 + n * 2}" fill="url(#${u}g)"/>`;
  if (n >= 3) for (const s of [-1, 1]) back += kite(s * 118, 66, 90 + n, s * 7, l.a, l.b) + kite(s * 100, 66, 94 + n, s * 7, l.a, l.c) + (n >= 5 ? kite(s * 82, 66, 99, s * 6, l.a, l.b) : '');
  if (n >= 6) back += `<g class="p-ro"><circle cx="100" cy="100" r="88" fill="none" stroke="#7c2bf0" stroke-width="5" opacity=".5"/><circle cx="100" cy="100" r="88" fill="none" stroke="#e6c4ff" stroke-width="2" stroke-dasharray="110 22 54 12 142 28 94 16"/></g>`;
  front += `<circle cx="100" cy="100" r="70" fill="none" stroke="#120a24" stroke-width="15"/><circle cx="100" cy="100" r="70" fill="none" stroke="url(#${u}r)" stroke-width="11"/><circle cx="100" cy="100" r="65.500" fill="none" stroke="${l.c}" stroke-width="2"/>`;
  if (n >= 2) for (const d of n >= 4 ? [45, 135, 225, 315] : [90, 270]) front += gem(d, 70, 6, l.gem);
  if (n >= 4) front += `<circle class="p-ro r2" cx="100" cy="100" r="70" fill="none" stroke="${hot}" stroke-width="2.500" stroke-linecap="round" stroke-dasharray="46 101 30 263"/>`;
  front += n >= 3 ? kite(-15, 66, 90, 9, l.a, l.b) + kite(15, 66, 90, 9, l.b, l.c) + kite(0, 64, 101, 11, l.a, l.b) : kite(0, 64, 90, 12, l.a, l.b); front += gem(0, 76, 9 + n * 0.6, l.gem) + (n >= 5 ? kite(180, 64, 90, 10, l.a, l.b) + gem(180, 74, 7, l.gem) : '');
  for (let i = 0; i < n * 2 - 1; i++) { const [x, y] = P(80 + ((i * 37) % 15), (i * 137.5 + 24) % 360).split(' ').map(Number), z = 3 + (i % 3) * 1.3; front += `<path class="p-sp" style="animation-delay:-${(i * 0.47).toFixed(2)}s" d="M${x} ${y - z}L${x + z * 0.4} ${y}L${x} ${y + z}L${x - z * 0.4} ${y}z" fill="${i % 2 ? '#fff' : l.gem[0]}"/>`; }
  const defs = `<defs><radialGradient id="${u}g"><stop offset=".55" stop-color="${hot}" stop-opacity=".85"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient><linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${l.a}"/><stop offset=".5" stop-color="${l.b}"/><stop offset=".75" stop-color="${l.a}"/><stop offset="1" stop-color="${l.c}"/></linearGradient></defs>`;
  return `<svg class="pfr b" viewBox="0 0 200 200" aria-hidden="true">${defs}${back}</svg><svg class="pfr" viewBox="0 0 200 200" aria-hidden="true">${front}</svg>`;
}
/** Portrait encadré, pour les cartes de joueur. Sans prestige, le portrait reste tel quel. */
export const framed = (n: number | undefined, html: string) => (n ? `<span class="pfw">${html}${frame(n)}</span>` : html);
